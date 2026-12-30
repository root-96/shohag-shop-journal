import { computed, reactive, shallowRef } from 'vue'
import {
  DEFAULT_API_URL,
  DEFAULT_SHOP_NAME,
  EMPTY_DB,
  IS_LOCALHOST,
  LOCAL_DEMO_DELAY_MS,
  STORAGE_KEYS
} from '../utils/constants.js'

export function waitLocalDemo(ms = LOCAL_DEMO_DELAY_MS) {
  if (import.meta.env?.VITEST || import.meta.env?.MODE === 'test' || ms <= 0) {
    return Promise.resolve()
  }
  return new Promise((resolve) => setTimeout(resolve, ms))
}
import { addMonthsIso, shiftIsoDate, todayIso } from '../utils/date.js'
import { SEED_DB } from '../utils/demo.js'
import { clone } from '../utils/format.js'
import { safeReadJson, safeReadStr, safeRemove, safeWriteJson, safeWriteStr } from '../utils/storage.js'

export function createAuthSyncStore({
  today,
  onSyncToday,
  showToast,
  showDialog,
  closeConnectModal,
  onAfterDataLoad
}) {
  const isGasHosted =
    typeof window !== 'undefined' &&
    Boolean(window.google && window.google.script && window.google.script.run)
  const allowLocalDemo = IS_LOCALHOST

  const apiUrl = shallowRef(safeReadStr(STORAGE_KEYS.API_URL, DEFAULT_API_URL))
  const appPin = shallowRef(safeReadStr(STORAGE_KEYS.APP_PIN, ''))
  const pinVerifiedDate = shallowRef(safeReadStr(STORAGE_KEYS.PIN_VERIFIED_DATE, ''))
  const pinExpiresOn = shallowRef(safeReadStr(STORAGE_KEYS.PIN_EXPIRES_ON, ''))
  const pinSessionDays = shallowRef(Number(safeReadStr(STORAGE_KEYS.PIN_DAYS, '1')) || 1)
  const verifiedPin = shallowRef(safeReadStr(STORAGE_KEYS.VERIFIED_PIN, ''))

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

  function ensureLocalDemoPin() {
    if (allowLocalDemo && !effectiveApiUrl.value && db.config && !db.config.App_PIN) {
      db.config.App_PIN = '1234'
    }
  }
  ensureLocalDemoPin()

  const saving = shallowRef(false)
  const savingLabel = shallowRef('')
  const loadingLive = shallowRef(false)
  const syncing = shallowRef(false)

  function startSaving(label = 'ডাটা সেভ হচ্ছে…') {
    savingLabel.value = label
    saving.value = true
  }

  function stopSaving() {
    saving.value = false
    savingLabel.value = ''
  }

  const pinInput = shallowRef('')
  const pinError = shallowRef('')
  const pinChecking = shallowRef(false)
  const showPin = shallowRef(false)

  const draftApiUrl = shallowRef(effectiveApiUrl.value || DEFAULT_API_URL)
  const draftPin = shallowRef(appPin.value)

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
    const expires =
      days >= 30 ? addMonthsIso(base, 1) : days > 1 ? shiftIsoDate(base, days) : base
    pinExpiresOn.value = expires
    pinSessionDays.value = days
    pinVerifiedDate.value = base
    verifiedPin.value = code
    appPin.value = code
    draftPin.value = code
    safeWriteStr(STORAGE_KEYS.PIN_EXPIRES_ON, expires)
    safeWriteStr(STORAGE_KEYS.PIN_DAYS, String(days))
    safeWriteStr(STORAGE_KEYS.PIN_VERIFIED_DATE, base)
    safeWriteStr(STORAGE_KEYS.VERIFIED_PIN, code)
    safeWriteStr(STORAGE_KEYS.APP_PIN, code)
    if (onSyncToday) onSyncToday(base)
    else today.value = base
  }

  async function callBackend(
    action,
    payload = {},
    pinOverride = null,
    withMeta = false,
    urlOverride = null
  ) {
    const pinToSend =
      pinOverride !== null ? pinOverride : verifiedPin.value || appPin.value || ''
    const targetUrl = urlOverride !== null ? urlOverride : effectiveApiUrl.value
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

      if (targetUrl) {
        const res = await fetch(targetUrl, {
          method: 'POST',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(15_000),
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action, pin: pinToSend, payload })
        })
        if (!res.ok) throw new Error(`Server error (HTTP ${res.status})`)
        const json = await res.json()
        if (!json.ok) throw new Error(json.error || 'Request failed')
        return withMeta
          ? { data: json.data ?? null, auth: json.auth ?? null }
          : json.data ?? json
      }

      if (!allowLocalDemo) {
        throw new Error('Google Sheet Web App URL is required.')
      }
      await waitLocalDemo()
      return withMeta ? { data: null, auth: null } : null
    } catch (err) {
      if (err instanceof DOMException && err.name === 'TimeoutError') {
        throw new Error('সার্ভার থেকে উত্তর আসতে দেরি হচ্ছে — আবার চেষ্টা করুন', { cause: err })
      }
      if (String(err.message || err).toLowerCase().includes('invalid pin')) {
        clearSessionState()
      }
      throw err
    }
  }

  async function unlockWithPin() {
    if (pinChecking.value) return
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
        await waitLocalDemo(350)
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
    draftPin.value = ''
    if (!allowLocalDemo || effectiveApiUrl.value) {
      applyServerData(clone(EMPTY_DB))
    }
  }

  async function refreshLive() {
    if (syncing.value || saving.value || (!isGasHosted && !effectiveApiUrl.value)) return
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
    if (saving.value) return
    const targetUrl = String(draftApiUrl.value || '').trim()
    if (!targetUrl) return
    try {
      const parsed = new URL(targetUrl)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('URL must start with https:// or http://')
      }
    } catch (err) {
      showDialog({
        title: 'Invalid URL',
        message: err.message || 'সঠিক Apps Script Web App URL দিন।',
        danger: true
      })
      return
    }
    startSaving('Google Sheet সংযুক্ত হচ্ছে…')
    try {
      const pinToTry = String(draftPin.value || verifiedPin.value || '').trim()
      if (pinToTry) {
        const res = await callBackend('bootstrap', {}, pinToTry, true, targetUrl)
        setApiUrl(targetUrl)
        if (res && res.data) applyServerData(res.data)
        applyPinUnlock(pinToTry, res?.auth)
        stopSaving()
        closeConnectModal()
        showToast('Google Sheet synced!')
      } else {
        setApiUrl(targetUrl)
        lockNow()
        stopSaving()
        closeConnectModal()
        showToast('Sheet connected — unlock with PIN', 'info')
      }
    } catch (err) {
      stopSaving()
      showDialog({ title: 'Sync Failed', message: err.message || String(err), danger: true })
    } finally {
      stopSaving()
    }
  }

  function useLocalMode() {
    if (!allowLocalDemo) return
    setApiUrl('')
    draftApiUrl.value = DEFAULT_API_URL
    const stored = safeReadJson(STORAGE_KEYS.LOCAL_DB, clone(SEED_DB))
    applyServerData(clone(stored))
    ensureLocalDemoPin()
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
    draftApiUrl.value = DEFAULT_API_URL
    return connectSheet()
  }

  function isSyncFieldDirty(field) {
    if (field === 'url') {
      const base = effectiveApiUrl.value || DEFAULT_API_URL
      return String(draftApiUrl.value || '').trim() !== String(base || '').trim()
    }
    if (field === 'pin') {
      return String(draftPin.value || '').trim() !== String(appPin.value || '').trim()
    }
    return false
  }

  return {
    isGasHosted,
    allowLocalDemo,
    effectiveApiUrl,
    pinExpiresOn,
    pinSessionDays,
    verifiedPin,
    db,
    saving,
    savingLabel,
    startSaving,
    stopSaving,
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
    useDefaultSheet,
    isSyncFieldDirty
  }
}
