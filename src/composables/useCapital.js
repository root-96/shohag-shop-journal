import { computed, reactive, watch } from 'vue'
import { CAPITAL_CHANNELS, CAPITAL_TYPES } from '../utils/constants.js'
import { nowDateTime } from '../utils/date.js'
import { sortCapitalRows, sumCapital } from '../utils/ledger.js'

export function createCapitalStore({
  today,
  db,
  saving,
  startSaving,
  stopSaving,
  callBackend,
  applyServerData,
  persistLocal,
  showToast,
  showDialog
}) {
  const capForm = reactive({
    date: today.value,
    direction: 'IN',
    amount: null,
    type: 'Added Invest',
    channel: 'Cash',
    note: ''
  })

  watch(
    () => capForm.direction,
    (dir) => {
      if (dir === 'OUT' && (capForm.type === 'Initial Invest' || capForm.type === 'Added Invest')) {
        capForm.type = 'Shop Expense'
      } else if (dir === 'IN' && (capForm.type === 'Owner Withdraw' || capForm.type === 'Shop Expense')) {
        capForm.type = 'Added Invest'
      }
    }
  )

  const capBaseline = reactive({
    date: capForm.date,
    direction: capForm.direction,
    amount: capForm.amount,
    type: capForm.type,
    channel: capForm.channel,
    note: capForm.note
  })

  function syncCapBaseline() {
    capBaseline.date = capForm.date
    capBaseline.direction = capForm.direction
    capBaseline.amount = capForm.amount
    capBaseline.type = capForm.type
    capBaseline.channel = capForm.channel
    capBaseline.note = capForm.note
  }

  function syncCapDateBaseline(nextDate) {
    capBaseline.date = nextDate
  }

  function isCapFieldDirty(field) {
    if (field === 'amount') {
      const curEmpty = capForm.amount === '' || capForm.amount === null || capForm.amount === undefined
      const baseEmpty = capBaseline.amount === '' || capBaseline.amount === null || capBaseline.amount === undefined
      if (curEmpty && baseEmpty) return false
      if (curEmpty || baseEmpty) return true
      return Number(capForm.amount) !== Number(capBaseline.amount)
    }
    return String(capForm[field] ?? '').trim() !== String(capBaseline[field] ?? '').trim()
  }

  const capitalTotals = computed(() => sumCapital(db.capital))
  const totalCapIn = computed(() => capitalTotals.value.totalIn)
  const totalCapOut = computed(() => capitalTotals.value.totalOut)

  async function addCapital() {
    if (saving.value || !capForm.amount || capForm.amount <= 0) return
    startSaving('লেনদেন যোগ হচ্ছে…')
    try {
      const remote = await callBackend('addCapital', { ...capForm })
      if (remote) applyServerData(remote)
      else {
        const nextNum =
          db.capital.reduce(
            (m, c) => Math.max(m, parseInt((c.txnId.match(/\d+/) || [0])[0], 10)),
            0
          ) + 1
        db.capital = sortCapitalRows([
          ...db.capital,
          {
            txnId: 'CAP-' + String(nextNum).padStart(3, '0'),
            date: capForm.date,
            direction: capForm.direction,
            amount: Number(capForm.amount),
            type: capForm.type,
            channel: capForm.channel,
            note: capForm.note,
            createdAt: nowDateTime()
          }
        ])
        persistLocal()
      }
      capForm.amount = null
      capForm.note = ''
      syncCapBaseline()
      stopSaving()
      showToast('লেনদেন যোগ হয়েছে')
    } catch (err) {
      stopSaving()
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      stopSaving()
    }
  }

  async function deleteCapital(txnId) {
    if (saving.value) return
    const confirmed = await showDialog({
      title: `${txnId} মুছবেন?`,
      message: 'এই লেনদেনটি স্থায়ীভাবে মুছে ফেলা হবে।',
      confirmText: 'হ্যাঁ, মুছুন',
      cancelText: 'বাতিল',
      danger: true
    })
    if (!confirmed) return
    startSaving('লেনদেন মুছে ফেলা হচ্ছে…')
    try {
      const remote = await callBackend('deleteCapital', { txnId })
      if (remote) applyServerData(remote)
      else {
        db.capital = db.capital.filter((c) => c.txnId !== txnId)
        persistLocal()
      }
      stopSaving()
      showToast('মুছে ফেলা হয়েছে')
    } catch (err) {
      stopSaving()
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      stopSaving()
    }
  }

  return {
    capForm,
    capitalTypes: CAPITAL_TYPES,
    capitalChannels: CAPITAL_CHANNELS,
    totalCapIn,
    totalCapOut,
    syncCapBaseline,
    syncCapDateBaseline,
    isCapFieldDirty,
    addCapital,
    deleteCapital
  }
}
