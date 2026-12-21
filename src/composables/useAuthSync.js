import { computed, reactive, ref } from 'vue'
import {
  DEFAULT_API_URL,
  DEFAULT_SHOP_NAME,
  EMPTY_DB,
  IS_LOCALHOST,
  STORAGE_KEYS
} from '../utils/constants.js'
import { addMonthsIso, shiftIsoDate, todayIso } from '../utils/date.js'
import { SEED_DB } from '../utils/demo.js'
import { clone } from '../utils/format.js'
import { safeReadJson, safeReadStr, safeRemove, safeWriteJson, safeWriteStr } from '../utils/storage.js'

export function createAuthSyncStore({
  today,
  showToast,
  showDialog,
  closeConnectModal,
  onAfterDataLoad
}) {
  const isGasHosted =
    typeof window !== 'undefined' &&
    Boolean(window.google && window.google.script && window.google.script.run)
  const allowLocalDemo = IS_LOCALHOST

  const apiUrl = ref(safeReadStr(STORAGE_KEYS.API_URL, DEFAULT_API_URL))
  const appPin = ref(safeReadStr(STORAGE_KEYS.APP_PIN, ''))
  const pinVerifiedDate = ref(safeReadStr(STORAGE_KEYS.PIN_VERIFIED_DATE, ''))
  const pinExpiresOn = ref(safeReadStr(STORAGE_KEYS.PIN_EXPIRES_ON, ''))
  const pinSessionDays = ref(Number(safeReadStr(STORAGE_KEYS.PIN_DAYS, '1')) || 1)
  const verifiedPin = ref(safeReadStr(STORAGE_KEYS.VERIFIED_PIN, ''))

  if (!pinExpiresOn.value && pinVerifiedDate.value === today.value && verifiedPin.value) {
    pinExpiresOn.value = pinVerifiedDate.value
    pinSessionDays.value = 1
    safeWriteStr(STORAGE_KEYS.PIN_EXPIRES_ON, pinExpiresOn.value)
    safeWriteStr(STORAGE_KEYS.PIN_DAYS, '1')
  }

  let initialLocalDb = null
  if (allowLocalDemo) {
    initialLocalDb = safeReadJson(STORAGE_KEYS.LOCAL_DB, clone(SEED_DB))
  } else {
    safeRemove(STORAGE_KEYS.LOCAL_DB)
    if (!apiUrl.value) {
      apiUrl.value = DEFAULT_API_URL
      safeWriteStr(STORAGE_KEYS.API_URL, DEFAULT_API_URL)
    }
  }

  const effectiveApiUrl = computed(() =>
    isGasHosted ? '' : apiUrl.value || (allowLocalDemo ? '' : DEFAULT_API_URL)
  )

  const db = reactive(
    allowLocalDemo && !effectiveApiUrl.value ? clone(initialLocalDb) : clone(EMPTY_DB)
  )

  const saving = ref(false)
  const loadingLive = ref(false)
  const syncing = ref(false)

  const pinInput = ref('')
  const pinError = ref('')
  const pinChecking = ref(false)
  const showPin = ref(false)

  const draftApiUrl = ref(effectiveApiUrl.value || DEFAULT_API_URL)
  const draftPin = ref(appPin.value)

  const isUnlocked = computed(
    () =>
      Boolean(verifiedPin.value) &&
      Boolean(pinExpiresOn.value) &&
      today.value <= pinExpiresOn.value
  )

  const shopName = computed(() => (db.config && db.config.Shop_Name) || DEFAULT_SHOP_NAME)
  const modeLabel = computed(() =>
    isGasHosted ? 'Apps Script' : effectiveApiUrl.value ? 'Google Sheet' : 'Local Demo'
  )

  function setApiUrl(val) {
    apiUrl.value = val
    safeWriteStr(STORAGE_KEYS.API_URL, val)
  }

  function applyServerData(data) {
    db.config = data.config || db.config
    db.settings = data.settings || []
    db.capital = data.capital || []
    db.details = data.details || []
    db.journal = data.journal || []
    onAfterDataLoad?.()
  }

  function persistLocal() {
    if (!allowLocalDemo) return
    safeWriteJson(
      STORAGE_KEYS.LOCAL_DB,
      clone({
        config: db.config,
        settings: db.settings,
        capital: db.capital,
        details: db.details,
        journal: db.journal
      })
    )
  }

  function clearSessionState() {
    pinVerifiedDate.value = ''
    pinExpiresOn.value = ''
    pinSessionDays.value = 1
    verifiedPin.value = ''
    appPin.value = ''
    safeRemove(STORAGE_KEYS.PIN_VERIFIED_DATE)
    safeRemove(STORAGE_KEYS.PIN_EXPIRES_ON)
    safeRemove(STORAGE_KEYS.PIN_DAYS)
    safeRemove(STORAGE_KEYS.VERIFIED_PIN)
    safeRemove(STORAGE_KEYS.APP_PIN)
    safeRemove(STORAGE_KEYS.LEGACY_PIN_TIER)
  }

  function applyPinUnlock(code, auth) {
    const days = Number(auth?.unlockDays) || 1
    const base = todayIso()
    today.value = base
    const expires =
      days >= 30 ? addMonthsIso(base, 1) : days > 1 ? shiftIsoDate(base, days) : base
    pinExpiresOn.value = expires
    pinSessionDays.value = days
    pinVerifiedDate.value = base
    verifiedPin.value = code
    appPin.value = code
    safeWriteStr(STORAGE_KEYS.PIN_EXPIRES_ON, expires)
    safeWriteStr(STORAGE_KEYS.PIN_DAYS, String(days))
    safeWriteStr(STORAGE_KEYS.PIN_VERIFIED_DATE, base)
    safeWriteStr(STORAGE_KEYS.VERIFIED_PIN, code)
    safeWriteStr(STORAGE_KEYS.APP_PIN, code)
  }

  async function callBackend(action, payload = {}, pinOverride = null, withMeta = false) {
    const pinToSend =
      pinOverride !== null ? pinOverride : verifiedPin.value || appPin.value || ''
    try {
      if (isGasHosted) {
        const fnMap = {
          bootstrap: 'apiBootstrap',
          verifyPin: 'apiVerifyPin',
          saveClosing: 'apiSaveClosing',
          addCapital: 'apiAddCapital',
          deleteCapital: 'apiDeleteCapital',
          saveSettings: 'apiSaveSettings'
        }
        return await new Promise((resolve, reject) => {
          const runner = window.google.script.run
            .withSuccessHandler((res) => {
              if (!res || !res.ok) return reject(new Error(res?.error || 'Apps Script error'))
              resolve(
                withMeta
                  ? { data: res.data ?? null, auth: res.auth ?? null }
                  : res.data ?? res
              )
            })
            .withFailureHandler(reject)
          runner[fnMap[action]](
            action === 'bootstrap' || action === 'verifyPin'
              ? pinToSend
              : { ...payload, pin: pinToSend }
          )
        })
      }

      if (effectiveApiUrl.value) {
        const res = await fetch(effectiveApiUrl.value, {
          method: 'POST',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(15_000),
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action, pin: pinToSend, payload })
        })
        const json = await res.json()
        if (!json.ok) throw new Error(json.error || 'Request failed')
        return withMeta
          ? { data: json.data ?? null, auth: json.auth ?? null }
          : json.data ?? json
      }

      if (!allowLocalDemo) {
        throw new Error('Google Sheet Web App URL is required.')
      }
      return withMeta ? { data: null, auth: null } : null
    } catch (err) {
      if (err instanceof DOMException && err.name === 'TimeoutError') {
        throw new Error('সার্ভার থেকে উত্তর আসতে দেরি হচ্ছে — আবার চেষ্টা করুন', { cause: err })
      }
      if (String(err.message || err).toLowerCase().includes('invalid pin')) {
        pinVerifiedDate.value = ''
        pinExpiresOn.value = ''
        pinSessionDays.value = 1
        verifiedPin.value = ''
        safeRemove(STORAGE_KEYS.PIN_VERIFIED_DATE)
        safeRemove(STORAGE_KEYS.PIN_EXPIRES_ON)
        safeRemove(STORAGE_KEYS.PIN_DAYS)
        safeRemove(STORAGE_KEYS.VERIFIED_PIN)
        safeRemove(STORAGE_KEYS.LEGACY_PIN_TIER)
      }
      throw err
    }
  }

  async function unlockWithPin() {
    const code = String(pinInput.value || '').trim()
    if (!code) {
      pinError.value = 'পিন লিখুন'
      return
    }
    pinError.value = ''
    pinChecking.value = true
    try {
      let auth = { unlockDays: 1 }
      if (isGasHosted || effectiveApiUrl.value || !allowLocalDemo) {
        const res = await callBackend('bootstrap', {}, code, true)
        if (res && res.data) applyServerData(res.data)
        if (res && res.auth) auth = res.auth
      } else {
        const expectedDaily = String((db.config && db.config.App_PIN) || '1234').trim()
        if (code !== expectedDaily) {
          throw new Error('ভুল পিন — আবার চেষ্টা করুন')
        }
      }
      applyPinUnlock(code, auth)
      pinInput.value = ''
      showPin.value = false
      showToast('আজকের জন্য আনলক হয়েছে')
    } catch (err) {
      pinError.value = err.message || 'ভুল পিন — আবার চেষ্টা করুন'
    } finally {
      pinChecking.value = false
    }
  }

  function lockNow() {
    clearSessionState()
    pinInput.value = ''
    pinError.value = ''
    if (!allowLocalDemo || effectiveApiUrl.value) {
      applyServerData(clone(EMPTY_DB))
    }
  }

  async function refreshLive() {
    if (!isGasHosted && !effectiveApiUrl.value) return
    syncing.value = true
    try {
      const data = await callBackend('bootstrap')
      if (data) applyServerData(data)
      showToast('লাইভ ডাটা আপডেট হয়েছে')
    } catch (err) {
      showToast(err.message || 'Sync failed', 'warning')
    } finally {
      syncing.value = false
    }
  }

  async function connectSheet() {
    saving.value = true
    try {
      setApiUrl(draftApiUrl.value)
      const pinToTry = String(draftPin.value || verifiedPin.value || '').trim()
      if (pinToTry) {
        const res = await callBackend('bootstrap', {}, pinToTry, true)
        if (res && res.data) applyServerData(res.data)
        applyPinUnlock(pinToTry, res?.auth)
        showToast('Google Sheet synced!')
      } else {
        lockNow()
        showToast('Sheet connected — unlock with PIN', 'info')
      }
      closeConnectModal()
    } catch (err) {
      showDialog({ title: 'Sync Failed', message: err.message || String(err), danger: true })
    } finally {
      saving.value = false
    }
  }

  function useLocalMode() {
    if (!allowLocalDemo) return
    setApiUrl('')
    draftApiUrl.value = DEFAULT_API_URL
    const stored = safeReadJson(STORAGE_KEYS.LOCAL_DB, clone(SEED_DB))
    applyServerData(clone(stored))
    closeConnectModal()
    showToast('Switched to Local Demo mode', 'info')
  }

  function resetLocalDemo() {
    if (!allowLocalDemo) return
    safeWriteJson(STORAGE_KEYS.LOCAL_DB, clone(SEED_DB))
    setApiUrl('')
    draftApiUrl.value = DEFAULT_API_URL
    applyServerData(clone(SEED_DB))
    closeConnectModal()
    showToast('Demo data reset!')
  }

  function useDefaultSheet() {
    setApiUrl(DEFAULT_API_URL)
    draftApiUrl.value = DEFAULT_API_URL
    connectSheet()
  }

  return {
    isGasHosted,
    allowLocalDemo,
    apiUrl,
    effectiveApiUrl,
    appPin,
    pinVerifiedDate,
    pinExpiresOn,
    pinSessionDays,
    verifiedPin,
    db,
    saving,
    loadingLive,
    syncing,
    pinInput,
    pinError,
    pinChecking,
    showPin,
    draftApiUrl,
    draftPin,
    isUnlocked,
    shopName,
    modeLabel,
    applyServerData,
    persistLocal,
    applyPinUnlock,
    callBackend,
    unlockWithPin,
    lockNow,
    refreshLive,
    connectSheet,
    useLocalMode,
    resetLocalDemo,
    useDefaultSheet
  }
}
