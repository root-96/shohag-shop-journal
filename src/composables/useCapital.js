import { computed, reactive } from 'vue'
import { CAPITAL_CHANNELS, CAPITAL_TYPES } from '../utils/constants.js'
import { nowDateTime, shiftIsoDate } from '../utils/date.js'

export function createCapitalStore({
  today,
  db,
  saving,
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

  const totalCapIn = computed(() =>
    db.capital
      .filter((c) => c.direction === 'IN')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
  )
  const totalCapOut = computed(() =>
    db.capital
      .filter((c) => c.direction === 'OUT')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
  )

  function shiftCapDate(days) {
    capForm.date = shiftIsoDate(capForm.date, days)
  }

  async function addCapital() {
    if (!capForm.amount || capForm.amount <= 0) return
    saving.value = true
    try {
      const remote = await callBackend('addCapital', { ...capForm })
      if (remote) applyServerData(remote)
      else {
        const nextNum =
          db.capital.reduce(
            (m, c) => Math.max(m, parseInt((c.txnId.match(/\d+/) || [0])[0], 10)),
            0
          ) + 1
        db.capital.unshift({
          txnId: 'CAP-' + String(nextNum).padStart(3, '0'),
          date: capForm.date,
          direction: capForm.direction,
          amount: Number(capForm.amount),
          type: capForm.type,
          channel: capForm.channel,
          note: capForm.note,
          createdAt: nowDateTime()
        })
        persistLocal()
      }
      capForm.amount = null
      capForm.note = ''
      showToast('লেনদেন যোগ হয়েছে')
    } catch (err) {
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      saving.value = false
    }
  }

  async function deleteCapital(txnId) {
    const confirmed = await showDialog({
      title: `${txnId} মুছবেন?`,
      message: 'এই লেনদেনটি স্থায়ীভাবে মুছে ফেলা হবে।',
      confirmText: 'হ্যাঁ, মুছুন',
      cancelText: 'বাতিল',
      danger: true
    })
    if (!confirmed) return
    saving.value = true
    try {
      const remote = await callBackend('deleteCapital', { txnId })
      if (remote) applyServerData(remote)
      else {
        db.capital = db.capital.filter((c) => c.txnId !== txnId)
        persistLocal()
      }
      showToast('মুছে ফেলা হয়েছে')
    } catch (err) {
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      saving.value = false
    }
  }

  return {
    capForm,
    capitalTypes: CAPITAL_TYPES,
    capitalChannels: CAPITAL_CHANNELS,
    totalCapIn,
    totalCapOut,
    shiftCapDate,
    addCapital,
    deleteCapital
  }
}
