import { computed, reactive, shallowRef } from 'vue'
import { makeUniqueItemId, nonNeg } from '../utils/ledger.js'

export function createSettingsStore({
  db,
  saving,
  startSaving,
  stopSaving,
  pinSessionDays,
  applyPinUnlock,
  callBackend,
  applyServerData,
  persistLocal,
  showToast,
  showDialog
}) {
  const settingsFilter = shallowRef('ALL')
  const settingsQuery = shallowRef('')
  const newItem = reactive({ category: 'CARD', displayName: '', unitPrice: null, note: '' })
  const newItemBaseline = reactive({ category: 'CARD', displayName: '', unitPrice: null, note: '' })
  const settingsBaseline = reactive({})
  const newPin = shallowRef('')

  function syncSettingsBaseline() {
    for (const k of Object.keys(settingsBaseline)) delete settingsBaseline[k]
    for (const s of db.settings || []) {
      settingsBaseline[s.itemId] = {
        active: Boolean(s.active),
        unitPrice: nonNeg(s.unitPrice)
      }
    }
  }
  syncSettingsBaseline()

  function isSettingFieldDirty(item, field) {
    const base = settingsBaseline[item.itemId]
    if (!base) return true
    if (field === 'active') return Boolean(item.active) !== base.active
    if (field === 'unitPrice') return nonNeg(item.unitPrice) !== base.unitPrice
    return false
  }

  const hasUnsavedSettings = computed(() =>
    (db.settings || []).some(
      (s) => isSettingFieldDirty(s, 'active') || isSettingFieldDirty(s, 'unitPrice')
    )
  )

  function isNewItemFieldDirty(field) {
    if (field === 'unitPrice') {
      const curEmpty = newItem.unitPrice === '' || newItem.unitPrice === null || newItem.unitPrice === undefined
      const baseEmpty = newItemBaseline.unitPrice === '' || newItemBaseline.unitPrice === null || newItemBaseline.unitPrice === undefined
      if (curEmpty && baseEmpty) return false
      if (curEmpty || baseEmpty) return true
      return Number(newItem.unitPrice) !== Number(newItemBaseline.unitPrice)
    }
    return String(newItem[field] ?? '').trim() !== String(newItemBaseline[field] ?? '').trim()
  }

  const filteredSettings = computed(() => {
    const q = settingsQuery.value.toLowerCase()
    return db.settings.filter(
      (s) =>
        (settingsFilter.value === 'ALL' || s.category === settingsFilter.value) &&
        (!q ||
          s.displayName.toLowerCase().includes(q) ||
          s.itemId.toLowerCase().includes(q) ||
          (s.note || '').toLowerCase().includes(q))
    )
  })

  const categoryCounts = computed(() => {
    const counts = { ALL: db.settings.length, MFS: 0, SIM: 0, CARD: 0 }
    for (const s of db.settings) {
      if (s.category in counts) counts[s.category] += 1
    }
    return counts
  })

  async function saveSettings(
    itemsOverride = null,
    toastMessage = 'সেটিংস সেভ হয়েছে',
    savingMessage = 'সেটিংস সেভ হচ্ছে…'
  ) {
    if (saving.value) return false
    const itemsToSave = (itemsOverride || db.settings).map((it) => ({
      ...it,
      unitPrice: nonNeg(it.unitPrice)
    }))
    startSaving(savingMessage)
    try {
      const remote = await callBackend('saveSettings', { items: itemsToSave })
      if (remote) applyServerData(remote)
      else {
        db.settings = itemsToSave
        persistLocal()
      }
      syncSettingsBaseline()
      stopSaving()
      showToast(toastMessage)
      return true
    } catch (err) {
      stopSaving()
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
      return false
    } finally {
      stopSaving()
    }
  }

  async function addSettingItem() {
    if (saving.value || !newItem.displayName || Number(newItem.unitPrice) <= 0) return false
    const itemId = makeUniqueItemId(
      newItem.category,
      newItem.displayName,
      db.settings.map((s) => s.itemId)
    )
    const nextItem = {
      itemId,
      category: newItem.category,
      displayName: newItem.displayName,
      unitPrice: Number(newItem.unitPrice),
      active: true,
      sortOrder: db.settings.length + 1,
      note: newItem.note
    }
    const ok = await saveSettings(
      [...db.settings, nextItem],
      'নতুন আইটেম যোগ হয়েছে',
      'নতুন আইটেম যোগ হচ্ছে…'
    )
    if (ok) {
      newItem.displayName = ''
      newItem.unitPrice = null
      newItem.note = ''
      newItemBaseline.category = newItem.category
    }
    return ok
  }

  async function updateAppPin() {
    if (saving.value) return
    const pinStr = String(newPin.value || '').trim()
    if (!/^\d{4,8}$/.test(pinStr)) {
      return showDialog({
        title: 'Invalid PIN',
        message: '৪ থেকে ৮ সংখ্যার পিন দিন (যেমন: 4567)'
      })
    }
    startSaving('পিন আপডেট হচ্ছে…')
    try {
      const remote = await callBackend('saveSettings', { appPin: pinStr })
      if (remote) applyServerData(remote)
      else {
        db.config = { ...(db.config || {}), App_PIN: pinStr }
        persistLocal()
      }
      if (Number(pinSessionDays.value) <= 1) {
        applyPinUnlock(pinStr, { unlockDays: 1 })
      }
      newPin.value = ''
      stopSaving()
      showToast('নতুন পিন সেভ হয়েছে')
    } catch (err) {
      stopSaving()
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      stopSaving()
    }
  }

  return {
    settingsFilter,
    settingsQuery,
    newItem,
    newPin,
    filteredSettings,
    categoryCounts,
    syncSettingsBaseline,
    isSettingFieldDirty,
    isNewItemFieldDirty,
    hasUnsavedSettings,
    saveSettings,
    addSettingItem,
    updateAppPin
  }
}
