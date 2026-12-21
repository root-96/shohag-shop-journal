import { computed, reactive, ref, watch } from 'vue'
import { copyTextToClipboard } from '../utils/browser.js'
import { fmtDate, nowDateTime, shiftIsoDate } from '../utils/date.js'
import {
  buildClosingPayload,
  buildWhatsAppSummary,
  computeJournalRows,
  computeSummaryKpis,
  getSavedNonZeroIdsForDate,
  getVisibleItemsByCategory
} from '../utils/ledger.js'

export function createJournalStore({
  today,
  db,
  shopName,
  saving,
  activeTab,
  callBackend,
  applyServerData,
  persistLocal,
  showToast,
  showDialog
}) {
  const selectedDate = ref(today.value)
  const formBalances = reactive({})
  const formCardQty = reactive({})
  const formCash = ref('')
  const formNotes = ref('')

  const savedNonZeroIdsForDate = computed(() =>
    getSavedNonZeroIdsForDate(db.details, selectedDate.value)
  )

  function activeByCategory(cat) {
    return getVisibleItemsByCategory({
      settings: db.settings,
      cat,
      savedNonZeroIds: savedNonZeroIdsForDate.value,
      formBalances,
      formCardQty
    })
  }

  const journalRows = computed(() => computeJournalRows(db.journal, db.details, db.capital))
  const isSavedDay = computed(() => db.journal.some((j) => j.date === selectedDate.value))

  const liveMfsTotal = computed(() =>
    activeByCategory('MFS').reduce((sum, it) => sum + (Number(formBalances[it.itemId]) || 0), 0)
  )
  const liveSimTotal = computed(() =>
    activeByCategory('SIM').reduce((sum, it) => sum + (Number(formBalances[it.itemId]) || 0), 0)
  )
  const liveCardsTotal = computed(() =>
    activeByCategory('CARD').reduce(
      (sum, it) => sum + (Number(formCardQty[it.itemId]) || 0) * Number(it.unitPrice || 0),
      0
    )
  )
  const liveTotalAssets = computed(
    () =>
      liveMfsTotal.value +
      liveSimTotal.value +
      liveCardsTotal.value +
      (Number(formCash.value) || 0)
  )

  const liveNetInvest = computed(() => {
    const upTo = db.capital.filter((c) => c.date <= selectedDate.value)
    const totalIn = upTo
      .filter((c) => c.direction === 'IN')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const totalOut = upTo
      .filter((c) => c.direction === 'OUT')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    return totalIn - totalOut
  })

  const liveOverallPL = computed(() => liveTotalAssets.value - liveNetInvest.value)
  const liveDailyPL = computed(() => {
    const prev = journalRows.value.find((r) => r.date < selectedDate.value)
    return prev ? liveOverallPL.value - prev.overallProfitLoss : liveOverallPL.value
  })

  const summaryKpis = computed(() => computeSummaryKpis(db.capital, journalRows.value))

  function loadDateIntoForm(dateStr) {
    Object.keys(formBalances).forEach((k) => delete formBalances[k])
    Object.keys(formCardQty).forEach((k) => delete formCardQty[k])
    const dayDetails = db.details.filter((d) => d.date === dateStr)
    for (const it of db.settings) {
      const found = dayDetails.find((d) => d.itemId === it.itemId)
      if (it.category === 'CARD') {
        const q = found ? Number(found.qty) : 0
        formCardQty[it.itemId] = q > 0 ? q : ''
      } else {
        const v = found ? Number(found.unitRate) : 0
        formBalances[it.itemId] = v > 0 ? v : ''
      }
    }
    const j = db.journal.find((r) => r.date === dateStr)
    const cash = j ? Number(j.cashInHand || 0) : 0
    formCash.value = cash > 0 ? cash : ''
    formNotes.value = j ? j.notes || '' : ''
  }

  watch(selectedDate, (d) => loadDateIntoForm(d))

  function shiftDate(days) {
    selectedDate.value = shiftIsoDate(selectedDate.value, days)
  }

  function stepCard(id, delta) {
    const next = Math.max(0, (Number(formCardQty[id]) || 0) + delta)
    formCardQty[id] = next > 0 ? next : ''
  }

  function openDate(date) {
    selectedDate.value = date
    activeTab.value = 'daily'
  }

  function copyPreviousDay() {
    const prev = journalRows.value.find((r) => r.date < selectedDate.value)
    if (!prev) return showToast('আগের কোনো দিনের হিসাব নেই', 'info')
    loadDateIntoForm(prev.date)
    showToast(`${fmtDate(prev.date)} থেকে ব্যালেন্স কপি হয়েছে`)
  }

  async function copyWhatsAppSummary() {
    const text = buildWhatsAppSummary({
      shopName: shopName.value,
      date: selectedDate.value,
      mfsTotal: liveMfsTotal.value,
      simTotal: liveSimTotal.value,
      cardsTotal: liveCardsTotal.value,
      cashInHand: formCash.value,
      totalAssets: liveTotalAssets.value,
      netInvest: liveNetInvest.value,
      overallPL: liveOverallPL.value,
      dailyPL: liveDailyPL.value
    })
    await copyTextToClipboard(text)
    showToast('Summary copied!')
  }

  async function saveClosing() {
    saving.value = true
    try {
      const date = selectedDate.value
      const payload = buildClosingPayload({
        date,
        mfsItems: activeByCategory('MFS'),
        simItems: activeByCategory('SIM'),
        cardItems: activeByCategory('CARD'),
        formBalances,
        formCardQty,
        formCash: formCash.value,
        formNotes: formNotes.value
      })

      const remote = await callBackend('saveClosing', payload)
      if (remote) applyServerData(remote)
      else {
        for (const it of payload.items) {
          const entryId = `${date}_${it.itemId}`
          const row = { entryId, date, ...it, lineTotal: it.qty * it.unitRate }
          const idx = db.details.findIndex((d) => d.entryId === entryId)
          if (idx >= 0) db.details[idx] = row
          else db.details.push(row)
        }
        const jIdx = db.journal.findIndex((r) => r.date === date)
        const jRow = {
          date,
          cashInHand: payload.cashInHand,
          notes: payload.notes,
          updatedAt: nowDateTime()
        }
        if (jIdx >= 0) db.journal[jIdx] = jRow
        else db.journal.unshift(jRow)
        persistLocal()
      }
      showToast(`${fmtDate(date)} হিসাব সেভ হয়েছে`)
    } catch (err) {
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      saving.value = false
    }
  }

  return {
    selectedDate,
    formBalances,
    formCardQty,
    formCash,
    formNotes,
    activeByCategory,
    journalRows,
    isSavedDay,
    liveMfsTotal,
    liveSimTotal,
    liveCardsTotal,
    liveTotalAssets,
    liveNetInvest,
    liveOverallPL,
    liveDailyPL,
    summaryKpis,
    loadDateIntoForm,
    shiftDate,
    stepCard,
    openDate,
    copyPreviousDay,
    copyWhatsAppSummary,
    saveClosing
  }
}
