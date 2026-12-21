import { ref } from 'vue'
import { openDatePicker } from '../utils/browser.js'
import { APP_RELEASE_DATE, APP_VERSION } from '../utils/constants.js'
import { fmtDate, isTodayDate as checkIsToday, todayIso } from '../utils/date.js'
import { brandColor, brandIcon, fmtMoney, fmtSigned } from '../utils/format.js'
import { createAuthSyncStore } from './useAuthSync.js'
import { createCapitalStore } from './useCapital.js'
import { createJournalStore } from './useJournal.js'
import { createSettingsStore } from './useSettings.js'
import { createUiStore } from './useUi.js'

let storeInstance = null

export function useAppStore() {
  if (storeInstance) return storeInstance

  const today = ref(todayIso())
  let journal = null

  const ui = createUiStore()

  const auth = createAuthSyncStore({
    today,
    showToast: ui.showToast,
    showDialog: ui.showDialog,
    closeConnectModal: ui.closeConnectModal,
    onAfterDataLoad: () => {
      journal?.loadDateIntoForm(journal.selectedDate.value)
    }
  })

  journal = createJournalStore({
    today,
    db: auth.db,
    shopName: auth.shopName,
    saving: auth.saving,
    activeTab: ui.activeTab,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocal: auth.persistLocal,
    showToast: ui.showToast,
    showDialog: ui.showDialog
  })

  const capital = createCapitalStore({
    today,
    db: auth.db,
    saving: auth.saving,
    callBackend: auth.callBackend,
    applyServerData: auth.applyServerData,
    persistLocal: auth.persistLocal,
    showToast: ui.showToast,
    showDialog: ui.showDialog
  })

  const settings = createSettingsStore({
    db: auth.db,
    saving: auth.saving,
    pinSessionDays: auth.pinSessionDays,
    verifiedPin: auth.verifiedPin,
    appPin: auth.appPin,
    pinVerifiedDate: auth.pinVerifiedDate,
    pinExpiresOn: auth.pinExpiresOn,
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
    const nowDate = todayIso()
    if (nowDate !== today.value) today.value = nowDate
  }

  storeInstance = {
    APP_VERSION,
    APP_RELEASE_DATE,
    today,
    refreshTodayDate,
    isTodayDate,
    fmtDate,
    fmtMoney,
    fmtSigned,
    brandColor,
    brandIcon,
    openDatePicker,
    ...ui,
    ...auth,
    ...journal,
    ...capital,
    ...settings
  }

  return storeInstance
}
