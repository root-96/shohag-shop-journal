<script setup>
import { onMounted, onUnmounted, watch } from 'vue'
import { useAppStore } from './composables/useAppStore.js'
import { setupDialogLightDismissFallback } from './utils/browser.js'
import { STORAGE_KEYS } from './utils/constants.js'
import PinLockScreen from './components/PinLockScreen.vue'
import LoadingScreen from './components/LoadingScreen.vue'
import TopBar from './components/TopBar.vue'
import SummaryBar from './components/SummaryBar.vue'
import AppTabs from './components/AppTabs.vue'
import DailyClosingTab from './components/DailyClosingTab.vue'
import CapitalTab from './components/CapitalTab.vue'
import ReportTab from './components/ReportTab.vue'
import SettingsTab from './components/SettingsTab.vue'
import MobileSaveDock from './components/MobileSaveDock.vue'
import ToastPopover from './components/ToastPopover.vue'
import SyncDialog from './components/dialogs/SyncDialog.vue'
import InstallDialog from './components/dialogs/InstallDialog.vue'
import ConfirmDialog from './components/dialogs/ConfirmDialog.vue'
import SavingDialog from './components/dialogs/SavingDialog.vue'

const store = useAppStore()

watch(
  () => store.shopName,
  (name) => {
    if (name && typeof document !== 'undefined') document.title = name
  },
  { immediate: true }
)

const cleanups = []

function onStorage(e) {
  if (e.key === STORAGE_KEYS.THEME) store.syncThemeFromStorage(e.newValue)
  if (e.key === STORAGE_KEYS.MOBILE_TABLE_VIEW) {
    store.mobileTableView = e.newValue === 'table' ? 'table' : 'cards'
  }
}

function onWheel() {
  const el = document.activeElement
  if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur()
}

function onOnline() {
  store.isOnline = true
}

function onOffline() {
  store.isOnline = false
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') store.refreshTodayDate()
}

function onBeforeInstallPrompt(e) {
  e.preventDefault()
  window.__deferredInstallPrompt = e
  store.deferredInstallPrompt = e
  store.scheduleInstallPopup(400, store.isGasHosted)
}

function onAppInstalled() {
  store.clearInstallPopupTimer()
  store.markInstallPromptSeen()
  store.closeInstallModal()
  store.deferredInstallPrompt = null
  window.__deferredInstallPrompt = null
  store.isStandalone = true
  store.showToast('অ্যাপ ইনস্টল হয়েছে!')
}

function onBeforeUnload(e) {
  if (store.saving || (store.isUnlocked && (store.hasUnsavedDaily || store.hasUnsavedSettings))) {
    e.preventDefault()
    e.returnValue = ''
  }
}

onMounted(async () => {
  store.applyTheme()
  setupDialogLightDismissFallback()

  cleanups.push(store.bindSystemThemeListener())
  window.addEventListener('storage', onStorage)
  document.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('focus', store.refreshTodayDate)
  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.addEventListener('appinstalled', onAppInstalled)
  window.addEventListener('beforeunload', onBeforeUnload)

  if (store.deferredInstallPrompt) {
    store.scheduleInstallPopup(400, store.isGasHosted)
  } else {
    store.scheduleInstallPopup(1200, store.isGasHosted)
  }

  if (store.isUnlocked && (store.isGasHosted || store.effectiveApiUrl)) {
    store.loadingLive = true
    try {
      const data = await store.callBackend('bootstrap')
      if (data) store.applyServerData(data)
    } catch (err) {
      store.showToast(err.message || 'Offline / sync failed', 'warning')
    } finally {
      store.loadingLive = false
    }
  }
})

onUnmounted(() => {
  store.clearInstallPopupTimer()
  store.clearToastTimer()
  for (const fn of cleanups) fn()
  cleanups.length = 0
  window.removeEventListener('storage', onStorage)
  document.removeEventListener('wheel', onWheel)
  window.removeEventListener('online', onOnline)
  window.removeEventListener('offline', onOffline)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  window.removeEventListener('focus', store.refreshTodayDate)
  window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.removeEventListener('appinstalled', onAppInstalled)
  window.removeEventListener('beforeunload', onBeforeUnload)
})
</script>

<template>
  <PinLockScreen v-if="!store.isUnlocked" />

  <template v-else>
    <LoadingScreen v-if="store.loadingLive" />

    <template v-else>
      <TopBar />
      <SummaryBar />

      <main id="main-content" class="container-lg my-3">
        <AppTabs />

        <DailyClosingTab v-show="store.activeTab === 'daily'" />
        <CapitalTab v-show="store.activeTab === 'capital'" />
        <ReportTab v-show="store.activeTab === 'history'" />
        <SettingsTab v-show="store.activeTab === 'settings'" />
      </main>

      <MobileSaveDock />
    </template>
  </template>

  <SyncDialog />
  <InstallDialog />
  <ConfirmDialog />
  <SavingDialog />
  <ToastPopover />
</template>
