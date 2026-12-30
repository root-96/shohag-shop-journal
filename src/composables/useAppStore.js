import { reactive, shallowRef } from 'vue'
import { APP_RELEASE_DATE, APP_VERSION } from '../utils/constants.js'
import { isTodayDate as checkIsToday, todayIso } from '../utils/date.js'
import { createAuthSyncStore } from './useAuthSync.js'
import { createCapitalStore } from './useCapital.js'
import { createJournalStore } from './useJournal.js'
import { createSettingsStore } from './useSettings.js'
import { createUiStore } from './useUi.js'

let storeInstance = null

export function useAppStore() {
  if (storeInstance) return storeInstance

  const today = shallowRef(todayIso())
  let auth = null
  let journal = null
  let capital = null
  let settings = null

  const ui = createUiStore()

  function syncTodayDate(nextDate = todayIso()) {
    const prevToday = today.value
    if (nextDate === prevToday) return
    today.value = nextDate
    if (journal && journal.selectedDate.value === prevToday) {
      journal.selectedDate.value = nextDate
    }
    if (capital && capital.capForm.date === prevToday) {
      capital.capForm.date = nextDate
      capital.syncCapDateBaseline?.(nextDate)
    }
    if (auth && !auth.isUnlocked.value) {
      auth.lockNow()
    }
  }

  auth = createAuthSyncStore({
    today,
    onSyncToday: syncTodayDate,
    showToast: ui.showToast,
    showDialog: ui.showDialog,
    closeConnectModal: ui.closeConnectModal,
    onAfterDataLoad: () => {
      journal?.loadDateIntoForm(journal.selectedDate.value)
      settings?.syncSettingsBaseline()
    }
  })

  journal = createJournalStore({
    today,
    db: auth.db,
    shopName: auth.shopName,
    saving: auth.saving,
    startSaving: auth.startSaving,
    stopSaving: auth.stopSaving,
    activeTab: ui.activeTab,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocal: auth.persistLocal,
    showToast: ui.showToast,
    showDialog: ui.showDialog
  })

  capital = createCapitalStore({
    today,
    db: auth.db,
    saving: auth.saving,
    startSaving: auth.startSaving,
    stopSaving: auth.stopSaving,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocal: auth.persistLocal,
    showToast: ui.showToast,
    showDialog: ui.showDialog
  })

  settings = createSettingsStore({
    db: auth.db,
    saving: auth.saving,
    startSaving: auth.startSaving,
    stopSaving: auth.stopSaving,
    pinSessionDays: auth.pinSessionDays,
    applyPinUnlock: auth.applyPinUnlock,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocal: auth.persistLocal,
    showToast: ui.showToast,
    showDialog: ui.showDialog
  })

  function isTodayDate(iso) {
    return checkIsToday(iso, today.value)
  }

  function refreshTodayDate() {
    syncTodayDate()
  }

  storeInstance = reactive({
    APP_VERSION,
    APP_RELEASE_DATE,
    today,
    refreshTodayDate,
    isTodayDate,
    ...ui,
    ...auth,
    ...journal,
    ...capital,
    ...settings
  })

  return storeInstance
}
