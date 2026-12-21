import { computed, reactive, ref } from 'vue'
import { makeUniqueItemId } from '../utils/ledger.js'

export function createSettingsStore({
  db,
  saving,
  pinSessionDays,
  applyPinUnlock,
  callBackend,
  applyServerData,
  persistLocal,
  showToast,
  showDialog
}) {
  const settingsFilter = ref('ALL')
  const settingsQuery = ref('')
  const newItem = reactive({ category: 'CARD', displayName: '', unitPrice: null, note: '' })
  const newPin = ref('')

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

  function countByCat(cat) {
    return cat === 'ALL'
      ? db.settings.length
      : db.settings.filter((s) => s.category === cat).length
  }

  async function saveSettings(itemsOverride = null, toastMessage = 'সেটিংস সেভ হয়েছে') {
    const itemsToSave = itemsOverride || db.settings
    saving.value = true
    try {
      const remote = await callBackend('saveSettings', { items: itemsToSave })
      if (remote) applyServerData(remote)
      else {
        if (itemsOverride) db.settings = itemsOverride
        persistLocal()
      }
      showToast(toastMessage)
      return true
    } catch (err) {
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
      return false
    } finally {
      saving.value = false
    }
  }

  async function addSettingItem() {
    if (!newItem.displayName || !newItem.unitPrice) return false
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
    const ok = await saveSettings([...db.settings, nextItem], 'নতুন আইটেম যোগ হয়েছে')
    if (ok) {
      newItem.displayName = ''
      newItem.unitPrice = null
      newItem.note = ''
    }
    return ok
  }

  async function updateAppPin() {
    const pinStr = String(newPin.value || '').trim()
    if (!/^\d{4,8}$/.test(pinStr)) {
      return showDialog({
        title: 'Invalid PIN',
        message: '৪ থেকে ৮ সংখ্যার পিন দিন (যেমন: 4567)'
      })
    }
    saving.value = true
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
      showToast('নতুন পিন সেভ হয়েছে')
    } catch (err) {
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      saving.value = false
    }
  }

  return {
    settingsFilter,
    settingsQuery,
    newItem,
    newPin,
    filteredSettings,
    countByCat,
    saveSettings,
    addSettingItem,
    updateAppPin
  }
}
