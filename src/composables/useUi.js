import { computed, markRaw, reactive, shallowRef } from 'vue'
import { STORAGE_KEYS, TABS } from '../utils/constants.js'
import { isRunningStandalone } from '../utils/browser.js'
import { safeReadStr, safeRemove, safeWriteStr } from '../utils/storage.js'

export function createUiStore() {
  const isOnline = shallowRef(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const activeTab = shallowRef('daily')

  const dialogRefs = markRaw({
    connect: null,
    install: null,
    confirm: null,
    saving: null,
    toast: null
  })

  // Theme (System / Light / Dark) following modern-web-guidance
  const darkMql =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  const systemTheme = shallowRef(darkMql?.matches ? 'dark' : 'light')

  function readStoredTheme() {
    const v = safeReadStr(STORAGE_KEYS.THEME, '')
    return v === 'light' || v === 'dark' ? v : 'system'
  }

  const themePref = shallowRef(readStoredTheme())
  const resolvedTheme = computed(() =>
    themePref.value === 'system' ? systemTheme.value : themePref.value
  )

  function applyTheme() {
    if (typeof document === 'undefined') return
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta) meta.content = themePref.value === 'system' ? 'light dark' : themePref.value
    document.documentElement.dataset.bsTheme = resolvedTheme.value
  }

  function setTheme(mode) {
    themePref.value = mode
    if (mode === 'system') safeRemove(STORAGE_KEYS.THEME)
    else safeWriteStr(STORAGE_KEYS.THEME, mode)
    applyTheme()
  }

  function toggleTheme() {
    const target = resolvedTheme.value === 'dark' ? 'light' : 'dark'
    setTheme(target === systemTheme.value ? 'system' : target)
  }

  function syncThemeFromStorage(val) {
    themePref.value = val === 'light' || val === 'dark' ? val : 'system'
    applyTheme()
  }

  function bindSystemThemeListener() {
    if (!darkMql) return () => {}
    const onChange = (e) => {
      systemTheme.value = e.matches ? 'dark' : 'light'
      applyTheme()
    }
    darkMql.addEventListener('change', onChange)
    return () => darkMql.removeEventListener('change', onChange)
  }

  // Mobile Cards / Table view preference (persisted)
  const mobileTableView = shallowRef(safeReadStr(STORAGE_KEYS.MOBILE_TABLE_VIEW, 'cards') === 'table' ? 'table' : 'cards')
  function toggleMobileTableView() {
    mobileTableView.value = mobileTableView.value === 'cards' ? 'table' : 'cards'
    safeWriteStr(STORAGE_KEYS.MOBILE_TABLE_VIEW, mobileTableView.value)
  }

  // Toast popover
  const toastState = reactive({ open: false, title: '', type: 'success' })
  let toastTimer = null

  const toastIcon = computed(() => {
    if (toastState.type === 'warning') return 'fa-triangle-exclamation text-warning'
    if (toastState.type === 'error') return 'fa-circle-xmark text-danger'
    if (toastState.type === 'info') return 'fa-circle-info text-primary'
    return 'fa-circle-check text-success'
  })

  function showToast(title, type = 'success') {
    toastState.title = title
    toastState.type = type
    toastState.open = true
    clearTimeout(toastTimer)
    const el = dialogRefs.toast
    if (el && typeof el.showPopover === 'function') {
      try {
        if (!el.matches(':popover-open')) el.showPopover()
      } catch {}
    }
    toastTimer = setTimeout(() => {
      toastState.open = false
      if (el && typeof el.hidePopover === 'function') {
        try {
          if (el.matches(':popover-open')) el.hidePopover()
        } catch {}
      }
    }, 2400)
  }

  function clearToastTimer() {
    clearTimeout(toastTimer)
  }

  // Native confirmation / alert <dialog>
  const confirmState = reactive({
    title: '',
    message: '',
    confirmText: 'ঠিক আছে',
    cancelText: '',
    danger: false
  })
  let activeDialogResolve = null
  let activeDialogHandler = null

  function showDialog({ title, message, confirmText = 'ঠিক আছে', cancelText = '', danger = false }) {
    const dlg = dialogRefs.confirm
    if (!dlg) return Promise.resolve(false)
    if (activeDialogHandler) {
      dlg.removeEventListener('close', activeDialogHandler)
      activeDialogHandler = null
    }
    if (activeDialogResolve) {
      const prevResolve = activeDialogResolve
      activeDialogResolve = null
      prevResolve(false)
    }
    if (dlg.open) dlg.close()
    dlg.returnValue = ''

    confirmState.title = title
    confirmState.message = message
    confirmState.confirmText = confirmText
    confirmState.cancelText = cancelText
    confirmState.danger = danger
    return new Promise((resolve) => {
      activeDialogResolve = resolve
      const onClose = () => {
        if (dlg.open) return
        dlg.removeEventListener('close', onClose)
        if (activeDialogHandler === onClose) activeDialogHandler = null
        const val = dlg.returnValue
        dlg.returnValue = ''
        if (activeDialogResolve === resolve) activeDialogResolve = null
        resolve(val === 'confirm')
      }
      activeDialogHandler = onClose
      dlg.addEventListener('close', onClose)
      dlg.showModal()
    })
  }

  function openConnectModal() {
    const dlg = dialogRefs.connect
    if (dlg && !dlg.open) dlg.showModal()
  }

  function closeConnectModal() {
    const dlg = dialogRefs.connect
    if (dlg && dlg.open) {
      dlg.close()
      dlg.returnValue = ''
    }
  }

  // PWA install prompt (one-time popup)
  const deferredInstallPrompt = shallowRef(
    typeof window !== 'undefined' ? window.__deferredInstallPrompt || null : null
  )
  const installPromptSeen = shallowRef(safeReadStr(STORAGE_KEYS.INSTALL_PROMPT_SEEN, '') === 'true')
  const isIos =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent || '')
  const isStandalone = shallowRef(isRunningStandalone())
  const canInstallPwa = computed(() => Boolean(deferredInstallPrompt.value) && !isStandalone.value)
  let installPopupTimer = null

  function markInstallPromptSeen() {
    installPromptSeen.value = true
    safeWriteStr(STORAGE_KEYS.INSTALL_PROMPT_SEEN, 'true')
  }

  function showInstallPopupOnce(isGasHosted = false) {
    if (installPromptSeen.value || isStandalone.value || isGasHosted) return
    if (
      dialogRefs.connect?.open ||
      dialogRefs.confirm?.open ||
      dialogRefs.install?.open ||
      dialogRefs.saving?.open
    ) return
    markInstallPromptSeen()
    dialogRefs.install?.showModal()
  }

  function scheduleInstallPopup(delayMs = 1200, isGasHosted = false) {
    if (installPromptSeen.value || isStandalone.value || isGasHosted) return
    clearTimeout(installPopupTimer)
    installPopupTimer = setTimeout(() => showInstallPopupOnce(isGasHosted), delayMs)
  }

  function clearInstallPopupTimer() {
    clearTimeout(installPopupTimer)
  }

  function closeInstallModal() {
    markInstallPromptSeen()
    const dlg = dialogRefs.install
    if (dlg && dlg.open) {
      dlg.close()
      dlg.returnValue = ''
    }
  }

  async function installPwa() {
    markInstallPromptSeen()
    closeInstallModal()
    const promptEvt = deferredInstallPrompt.value
    if (!promptEvt) return
    try {
      await promptEvt.prompt()
      const choice = await promptEvt.userChoice.catch(() => ({ outcome: 'dismissed' }))
      if (choice && choice.outcome === 'accepted') {
        showToast('অ্যাপ ইনস্টল হচ্ছে...')
      }
    } catch {
      // Prompt may have been invalidated by the browser
    } finally {
      deferredInstallPrompt.value = null
      if (typeof window !== 'undefined') window.__deferredInstallPrompt = null
    }
  }

  function onTabKeydown(e, idx) {
    let next = -1
    if (e.key === 'ArrowRight') next = (idx + 1) % TABS.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TABS.length - 1
    if (next < 0) return
    e.preventDefault()
    activeTab.value = TABS[next].id
    const target = document.getElementById(`tab-${TABS[next].id}`)
    target?.focus()
  }

  return {
    isOnline,
    activeTab,
    tabs: TABS,
    dialogRefs,
    systemTheme,
    themePref,
    resolvedTheme,
    applyTheme,
    setTheme,
    toggleTheme,
    syncThemeFromStorage,
    bindSystemThemeListener,
    mobileTableView,
    toggleMobileTableView,
    toastState,
    toastIcon,
    showToast,
    clearToastTimer,
    confirmState,
    showDialog,
    openConnectModal,
    closeConnectModal,
    deferredInstallPrompt,
    installPromptSeen,
    isIos,
    isStandalone,
    canInstallPwa,
    markInstallPromptSeen,
    showInstallPopupOnce,
    scheduleInstallPopup,
    clearInstallPopupTimer,
    closeInstallModal,
    installPwa,
    onTabKeydown
  }
}
