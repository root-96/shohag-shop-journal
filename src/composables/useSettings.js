import { computed, reactive, ref } from 'vue'
import { STORAGE_KEYS } from '../utils/constants.js'
import { todayIso } from '../utils/date.js'
import { safeWriteStr } from '../utils/storage.js'

export function createSettingsStore({
  db,
  saving,
  pinSessionDays,
  verifiedPin,
  appPin,
  pinVerifiedDate,
  pinExpiresOn,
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

  async function saveSettings() {
    saving.value = true
    try {
      const remote = await callBackend('saveSettings', { items: db.settings })
      if (remote) applyServerData(remote)
      else persistLocal()
      showToast('সেটিংস সেভ হয়েছে')
    } catch (err) {
      showDialog({ title: 'Error', message: err.message || String(err), danger: true })
    } finally {
      saving.value = false
    }
  }

  function addSettingItem() {
    if (!newItem.displayName || !newItem.unitPrice) return
    const slug =
      newItem.displayName
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .toUpperCase() || Date.now()
    db.settings.push({
      itemId: `${newItem.category}_${slug}`.slice(0, 28),
      category: newItem.category,
      displayName: newItem.displayName,
      unitPrice: Number(newItem.unitPrice),
      active: true,
      sortOrder: db.settings.length + 1,
      note: newItem.note
    })
    newItem.displayName = ''
    newItem.unitPrice = null
    newItem.note = ''
    saveSettings()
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
        const now = todayIso()
        verifiedPin.value = pinStr
        appPin.value = pinStr
        pinVerifiedDate.value = now
        pinExpiresOn.value = now
        safeWriteStr(STORAGE_KEYS.VERIFIED_PIN, pinStr)
        safeWriteStr(STORAGE_KEYS.APP_PIN, pinStr)
        safeWriteStr(STORAGE_KEYS.PIN_VERIFIED_DATE, now)
        safeWriteStr(STORAGE_KEYS.PIN_EXPIRES_ON, now)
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
