import { computed, reactive, shallowRef, watch } from 'vue'
import { copyTextToClipboard } from '../utils/browser.js'
import { fmtDate, nowDateTime } from '../utils/date.js'
import {
  buildClosingPayload,
  buildWhatsAppSummary,
  computeJournalRows,
  computeSummaryKpis,
  getSavedNonZeroIdsForDate,
  getVisibleItemsByCategory,
  nonNeg,
  sumCapital
} from '../utils/ledger.js'

export function createJournalStore({
  today,
  db,
  shopName,
  saving,
  startSaving,
  stopSaving,
  activeTab,
  callBackend,
  applyServerData,
  persistLocal,
  showToast,
  showDialog
}) {
  const selectedDate = shallowRef(today.value)
  const formBalances = reactive({})
  const formCardQty = reactive({})
  const formCardRates = reactive({})
  const formCash = shallowRef('')
  const formNotes = shallowRef('')
  const savedBaseline = reactive({
    balances: {},
    cardQty: {},
    cash: 0,
    notes: ''
  })

  const savedNonZeroIdsForDate = computed(() =>
    getSavedNonZeroIdsForDate(db.details, selectedDate.value)
  )

  const visibleMfsItems = computed(() =>
    getVisibleItemsByCategory({
      settings: db.settings,
      cat: 'MFS',
      savedNonZeroIds: savedNonZeroIdsForDate.value,
      formBalances,
      formCardQty
    })
  )

  const visibleSimItems = computed(() =>
    getVisibleItemsByCategory({
      settings: db.settings,
      cat: 'SIM',
      savedNonZeroIds: savedNonZeroIdsForDate.value,
      formBalances,
      formCardQty
    })
  )

  const visibleCardItems = computed(() =>
    getVisibleItemsByCategory({
      settings: db.settings,
      cat: 'CARD',
      savedNonZeroIds: savedNonZeroIdsForDate.value,
      formBalances,
      formCardQty
    })
  )

  const journalRows = computed(() => computeJournalRows(db.journal, db.details, db.capital))
  const isSavedDay = computed(() => db.journal.some((j) => j.date === selectedDate.value))

  function cardRateFor(item) {
    return formCardRates[item.itemId] !== undefined
      ? nonNeg(formCardRates[item.itemId])
      : nonNeg(item.unitPrice)
  }

  const liveMfsTotal = computed(() =>
    visibleMfsItems.value.reduce((sum, it) => sum + nonNeg(formBalances[it.itemId]), 0)
  )
  const liveSimTotal = computed(() =>
    visibleSimItems.value.reduce((sum, it) => sum + nonNeg(formBalances[it.itemId]), 0)
  )
  const liveCardsTotal = computed(() =>
    visibleCardItems.value.reduce(
      (sum, it) => sum + nonNeg(formCardQty[it.itemId]) * cardRateFor(it),
      0
    )
  )
  const liveTotalAssets = computed(
    () =>
      liveMfsTotal.value +
      liveSimTotal.value +
      liveCardsTotal.value +
      nonNeg(formCash.value)
  )

  const liveNetInvest = computed(() => sumCapital(db.capital, selectedDate.value).netInvest)

  const prevJournalRow = computed(() =>
    journalRows.value.find((r) => r.date < selectedDate.value) || null
  )

  const liveOverallPL = computed(() => liveTotalAssets.value - liveNetInvest.value)
  const liveDailyPL = computed(() =>
    prevJournalRow.value
      ? liveOverallPL.value - prevJournalRow.value.overallProfitLoss
      : liveOverallPL.value
  )

  const summaryKpis = computed(() => computeSummaryKpis(db.capital, journalRows.value))

  function loadDateIntoForm(dateStr, { updateBaseline = true } = {}) {
    Object.keys(formBalances).forEach((k) => delete formBalances[k])
    Object.keys(formCardQty).forEach((k) => delete formCardQty[k])
    if (updateBaseline) {
      Object.keys(formCardRates).forEach((k) => delete formCardRates[k])
      Object.keys(savedBaseline.balances).forEach((k) => delete savedBaseline.balances[k])
      Object.keys(savedBaseline.cardQty).forEach((k) => delete savedBaseline.cardQty[k])
    }
    const dayDetails = db.details.filter((d) => d.date === dateStr)
    for (const it of db.settings) {
      const found = dayDetails.find((d) => d.itemId === it.itemId)
      if (it.category === 'CARD') {
        const q = found ? Number(found.qty) : 0
        formCardQty[it.itemId] = q > 0 ? q : ''
        if (updateBaseline) {
          savedBaseline.cardQty[it.itemId] = nonNeg(q)
          if (found && Number(found.unitRate) > 0) {
            formCardRates[it.itemId] = nonNeg(found.unitRate)
          }
        }
      } else {
        const v = found ? Number(found.unitRate) : 0
        formBalances[it.itemId] = v > 0 ? v : ''
        if (updateBaseline) savedBaseline.balances[it.itemId] = nonNeg(v)
      }
    }
    const j = db.journal.find((r) => r.date === dateStr)
    const cash = j ? Number(j.cashInHand || 0) : 0
    const notes = j ? j.notes || '' : ''
    formCash.value = cash > 0 ? cash : ''
    formNotes.value = notes
    if (updateBaseline) {
      savedBaseline.cash = nonNeg(cash)
      savedBaseline.notes = String(notes).trim()
    }
  }

  function isBalanceDirty(itemId) {
    return nonNeg(formBalances[itemId]) !== nonNeg(savedBaseline.balances[itemId])
  }

  function isCardQtyDirty(itemId) {
    return nonNeg(formCardQty[itemId]) !== nonNeg(savedBaseline.cardQty[itemId])
  }

  const isCashDirty = computed(() => nonNeg(formCash.value) !== nonNeg(savedBaseline.cash))
  const isNotesDirty = computed(
    () => String(formNotes.value || '').trim() !== String(savedBaseline.notes || '').trim()
  )
  const hasUnsavedDaily = computed(
    () =>
      isCashDirty.value ||
      isNotesDirty.value ||
      visibleMfsItems.value.some((it) => isBalanceDirty(it.itemId)) ||
      visibleSimItems.value.some((it) => isBalanceDirty(it.itemId)) ||
      visibleCardItems.value.some((it) => isCardQtyDirty(it.itemId))
  )

  watch(selectedDate, (d) => loadDateIntoForm(d), { immediate: true })

  function stepCard(id, delta) {
    const next = Math.max(0, (Number(formCardQty[id]) || 0) + delta)
    formCardQty[id] = next > 0 ? next : ''
  }

  function openDate(date) {
    selectedDate.value = date
    activeTab.value = 'daily'
  }

  function copyPreviousDay() {
    const prev = prevJournalRow.value
    if (!prev) return showToast('আগের কোনো দিনের হিসাব নেই', 'info')
    loadDateIntoForm(prev.date, { updateBaseline: false })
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
    if (saving.value) return
    startSaving('দৈনিক হিসাব সেভ হচ্ছে…')
    try {
      const date = selectedDate.value
      const payload = buildClosingPayload({
        date,
        mfsItems: visibleMfsItems.value,
        simItems: visibleSimItems.value,
        cardItems: visibleCardItems.value,
        formBalances,
        formCardQty,
        formCardRates,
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
        loadDateIntoForm(date, { updateBaseline: true })
      }
      stopSaving()
      showToast(`${fmtDate(date)} হিসাব সেভ হয়েছে`)
    } catch (err) {
      stopSaving()
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      stopSaving()
    }
  }

  return {
    selectedDate,
    formBalances,
    formCardQty,
    formCardRates,
    cardRateFor,
    formCash,
    formNotes,
    visibleMfsItems,
    visibleSimItems,
    visibleCardItems,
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
    isBalanceDirty,
    isCardQtyDirty,
    isCashDirty,
    isNotesDirty,
    hasUnsavedDaily,
    stepCard,
    openDate,
    copyPreviousDay,
    copyWhatsAppSummary,
    saveClosing
  }
}
