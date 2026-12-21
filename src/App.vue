<script setup>
import { onMounted, watch } from 'vue'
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

const store = useAppStore()

watch(
  () => store.shopName.value,
  (name) => {
    if (name && typeof document !== 'undefined') document.title = name
  },
  { immediate: true }
)

onMounted(async () => {
  store.applyTheme()
  setupDialogLightDismissFallback()

  if (store.darkMql) {
    store.darkMql.addEventListener('change', (e) => {
      store.systemTheme.value = e.matches ? 'dark' : 'light'
      store.applyTheme()
    })
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEYS.THEME) {
      store.themePref.value = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system'
      store.applyTheme()
    }
    if (e.key === STORAGE_KEYS.MOBILE_TABLE_VIEW) {
      store.mobileTableView.value = e.newValue === 'table' ? 'table' : 'cards'
    }
  })

  document.addEventListener(
    'wheel',
    () => {
      const el = document.activeElement
      if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur()
    },
    { passive: true }
  )

  window.addEventListener('online', () => {
    store.isOnline.value = true
  })
  window.addEventListener('offline', () => {
    store.isOnline.value = false
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') store.refreshTodayDate()
  })
  window.addEventListener('focus', store.refreshTodayDate)

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    window.__deferredInstallPrompt = e
    store.deferredInstallPrompt.value = e
    store.scheduleInstallPopup(400, store.isGasHosted)
  })

  window.addEventListener('appinstalled', () => {
    store.clearInstallPopupTimer()
    store.markInstallPromptSeen()
    store.closeInstallModal()
    store.deferredInstallPrompt.value = null
    window.__deferredInstallPrompt = null
    store.isStandalone.value = true
    store.showToast('অ্যাপ ইনস্টল হয়েছে!')
  })

  if (store.deferredInstallPrompt.value) {
    store.scheduleInstallPopup(400, store.isGasHosted)
  } else {
    store.scheduleInstallPopup(1200, store.isGasHosted)
  }

  if (store.allowLocalDemo && !store.effectiveApiUrl.value && store.db.config && !store.db.config.App_PIN) {
    store.db.config.App_PIN = '1234'
  }

  store.loadDateIntoForm(store.selectedDate.value)

  if (store.isUnlocked.value && (store.isGasHosted || store.effectiveApiUrl.value)) {
    store.loadingLive.value = true
    try {
      const data = await store.callBackend('bootstrap')
      if (data) store.applyServerData(data)
    } catch (err) {
      store.showToast(err.message || 'Offline / sync failed', 'warning')
    } finally {
      store.loadingLive.value = false
    }
  }
})
</script>

<template>
  <PinLockScreen v-if="!store.isUnlocked.value" />

  <template v-else>
    <LoadingScreen v-if="store.loadingLive.value" />

    <template v-else>
      <TopBar />
      <SummaryBar />

      <main class="container-lg my-3">
        <AppTabs />

        <DailyClosingTab v-show="store.activeTab.value === 'daily'" />
        <CapitalTab v-show="store.activeTab.value === 'capital'" />
        <ReportTab v-show="store.activeTab.value === 'history'" />
        <SettingsTab v-show="store.activeTab.value === 'settings'" />
      </main>

      <MobileSaveDock />
    </template>
  </template>

  <SyncDialog />
  <InstallDialog />
  <ConfirmDialog />
  <ToastPopover />
</template>
