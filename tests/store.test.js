import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEYS } from '../src/utils/constants.js'

describe('useAppStore integration', () => {
  beforeEach(() => {
    localStorage.clear()
    document.head.innerHTML = '<meta name="color-scheme" content="light dark">'
    document.documentElement.removeAttribute('data-bs-theme')
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('dark') ? false : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
    vi.resetModules()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('supports blank-for-zero stepping, theme toggle reverting to system, and mobile view persistence', async () => {
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    // Blank-for-zero stepCard
    store.formCardQty.CARD_GP_29 = ''
    store.stepCard('CARD_GP_29', 1)
    expect(store.formCardQty.CARD_GP_29).toBe(1)
    store.stepCard('CARD_GP_29', -1)
    expect(store.formCardQty.CARD_GP_29).toBe('')

    // Theme toggle (OS is light -> toggle stores 'dark' -> toggle removes key back to 'system')
    expect(store.themePref).toBe('system')
    store.toggleTheme()
    expect(store.themePref).toBe('dark')
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe('dark')
    expect(document.documentElement.dataset.bsTheme).toBe('dark')

    store.toggleTheme()
    expect(store.themePref).toBe('system')
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBeNull()
    expect(document.querySelector('meta[name="color-scheme"]').content).toBe('light dark')

    // Mobile table view toggle persists
    expect(store.mobileTableView).toBe('cards')
    store.toggleMobileTableView()
    expect(store.mobileTableView).toBe('table')
    expect(localStorage.getItem(STORAGE_KEYS.MOBILE_TABLE_VIEW)).toBe('table')
  })

  it('handles Local Demo unlock, lock, and extended unlockDays silently', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    store.applyPinUnlock('1234', { unlockDays: 30 })
    expect(store.isUnlocked).toBe(true)
    expect(store.pinSessionDays).toBe(30)
    expect(store.pinExpiresOn > store.today).toBe(true)

    store.lockNow()
    expect(store.isUnlocked).toBe(false)
    expect(localStorage.getItem(STORAGE_KEYS.VERIFIED_PIN)).toBeNull()
  })

  it('keeps db.settings unchanged when adding an item fails and clears form only on success', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, 'https://example.com/exec')
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      json: async () => ({ ok: false, error: 'Server error' })
    })
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    const beforeCount = store.db.settings.length
    store.newItem.category = 'CARD'
    store.newItem.displayName = 'GP 59'
    store.newItem.unitPrice = 59
    store.newItem.note = 'Test'

    const failed = await store.addSettingItem()
    expect(failed).toBe(false)
    expect(store.db.settings.length).toBe(beforeCount)
    expect(store.newItem.displayName).toBe('GP 59')
    expect(store.newItem.unitPrice).toBe(59)

    fetchSpy.mockRestore()
    store.useLocalMode()
    const ok = await store.addSettingItem()
    expect(ok).toBe(true)
    expect(store.db.settings.some((s) => s.displayName === 'GP 59')).toBe(true)
    expect(store.newItem.displayName).toBe('')
    expect(store.newItem.unitPrice).toBeNull()
  })

  it('rejects non-OK HTTP responses cleanly in callBackend', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, 'https://example.com/exec')
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({})
    })
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    await expect(store.callBackend('bootstrap')).rejects.toThrow('Server error (HTTP 500)')
    fetchSpy.mockRestore()
  })

  it('exposes cached visible items, category counts, and loads initial form automatically', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    expect(store.visibleMfsItems.length).toBeGreaterThan(0)
    expect(store.visibleCardItems.length).toBeGreaterThan(0)
    expect(store.categoryCounts.ALL).toBe(store.db.settings.length)
    expect(
      store.categoryCounts.MFS + store.categoryCounts.SIM + store.categoryCounts.CARD
    ).toBe(store.db.settings.length)
    // Immediate watch populated blank-for-zero entries for all active items
    expect(Object.keys(store.formBalances).length).toBeGreaterThan(0)
    expect(Object.keys(store.formCardQty).length).toBeGreaterThan(0)
  })

  it('rolls selectedDate and capForm.date forward across midnight, preserves historical dates, and clears db on expiry', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-23T23:55:00'))
    localStorage.setItem(STORAGE_KEYS.API_URL, 'https://example.com/exec')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    store.applyServerData({
      config: { Shop_Name: 'Test' },
      settings: [{ itemId: 'MFS_BKASH', category: 'MFS', displayName: 'bKash', unitPrice: 1, active: true, sortOrder: 1 }],
      capital: [],
      details: [],
      journal: [{ date: '2026-12-23', cashInHand: 500, notes: '' }]
    })
    store.applyPinUnlock('1234', { unlockDays: 1 })
    expect(store.isUnlocked).toBe(true)
    expect(store.selectedDate).toBe('2026-12-23')
    expect(store.capForm.date).toBe('2026-12-23')

    // Advance past midnight -> both dates roll forward and expired session wipes in-memory db
    vi.setSystemTime(new Date('2026-12-24T00:05:00'))
    store.refreshTodayDate()
    expect(store.today).toBe('2026-12-24')
    expect(store.selectedDate).toBe('2026-12-24')
    expect(store.capForm.date).toBe('2026-12-24')
    expect(store.isUnlocked).toBe(false)
    expect(store.db.journal).toHaveLength(0)

    // Historical selectedDate is preserved on another day rollover
    store.selectedDate = '2026-12-05'
    vi.setSystemTime(new Date('2026-12-25T00:05:00'))
    store.refreshTodayDate()
    expect(store.today).toBe('2026-12-25')
    expect(store.selectedDate).toBe('2026-12-05')
    expect(store.capForm.date).toBe('2026-12-25')
  })

  it('preserves stored API URL when connectSheet fails and clears draftPin on lockNow', async () => {
    const goodUrl = 'https://good.example.com/exec'
    const badUrl = 'https://bad.example.com/exec'
    localStorage.setItem(STORAGE_KEYS.API_URL, goodUrl)
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({})
    })
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    store.draftApiUrl = badUrl
    store.draftPin = '9999'
    await store.connectSheet()
    expect(localStorage.getItem(STORAGE_KEYS.API_URL)).toBe(goodUrl)
    expect(store.effectiveApiUrl).toBe(goodUrl)

    store.lockNow()
    expect(store.draftPin).toBe('')
  })

  it('ignores duplicate addCapital calls while saving is in flight', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    const beforeCount = store.db.capital.length
    store.capForm.amount = 1000
    store.saving = true
    await store.addCapital()
    expect(store.db.capital.length).toBe(beforeCount)
    store.saving = false
    await store.addCapital()
    expect(store.db.capital.length).toBe(beforeCount + 1)
  })

  it('handles re-entrant showDialog without resolving the new dialog early', async () => {
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    const dlg = document.createElement('dialog')
    dlg.open = false
    dlg.returnValue = ''
    dlg.showModal = function () {
      this.open = true
    }
    dlg.close = function (val = '') {
      if (val !== undefined) this.returnValue = val
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
    store.dialogRefs.confirm = dlg

    const first = store.showDialog({ title: 'First', message: 'One', confirmText: 'OK' })
    const second = store.showDialog({ title: 'Second', message: 'Two', confirmText: 'Yes' })
    expect(await first).toBe(false)

    let secondSettled = false
    second.then(() => {
      secondSettled = true
    })
    await Promise.resolve()
    expect(secondSettled).toBe(false)

    dlg.close('confirm')
    expect(await second).toBe(true)
  })

  it('tracks dirty state across daily closing (including copyPreviousDay), capital, and settings until saved', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    // Daily closing: clean on load, dirty on change, clean on revert, dirty on copyPreviousDay, clean after saveClosing
    store.selectedDate = '2026-12-06'
    await Promise.resolve()
    const origBkash = store.formBalances.MFS_BKASH
    expect(store.isBalanceDirty('MFS_BKASH')).toBe(false)
    expect(store.isCashDirty).toBe(false)

    store.formBalances.MFS_BKASH = Number(origBkash) + 500
    expect(store.isBalanceDirty('MFS_BKASH')).toBe(true)
    expect(store.hasUnsavedDaily).toBe(true)
    store.formBalances.MFS_BKASH = origBkash
    expect(store.isBalanceDirty('MFS_BKASH')).toBe(false)
    expect(store.hasUnsavedDaily).toBe(false)

    store.copyPreviousDay()
    expect(store.isCashDirty).toBe(true)
    await store.saveClosing()
    expect(store.isCashDirty).toBe(false)
    expect(store.isBalanceDirty('MFS_BKASH')).toBe(false)

    // Capital form
    expect(store.isCapFieldDirty('amount')).toBe(false)
    store.capForm.amount = 2500
    expect(store.isCapFieldDirty('amount')).toBe(true)
    await store.addCapital()
    expect(store.isCapFieldDirty('amount')).toBe(false)

    // Settings
    const target = store.db.settings[0]
    expect(store.isSettingFieldDirty(target, 'unitPrice')).toBe(false)
    target.unitPrice = Number(target.unitPrice) + 5
    expect(store.isSettingFieldDirty(target, 'unitPrice')).toBe(true)
    expect(store.hasUnsavedSettings).toBe(true)
    await store.saveSettings()
    expect(store.isSettingFieldDirty(target, 'unitPrice')).toBe(false)
    expect(store.hasUnsavedSettings).toBe(false)

    // Sync modal PIN matches freshly unlocked PIN (no false-positive dirty state)
    store.applyPinUnlock('1234', { unlockDays: 1 })
    expect(store.isSyncFieldDirty('pin')).toBe(false)
    store.draftPin = '5678'
    expect(store.isSyncFieldDirty('pin')).toBe(true)
  })

  it('auto-switches capForm.type when toggling capForm.direction', async () => {
    const { nextTick } = await import('vue')
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    expect(store.capForm.direction).toBe('IN')
    expect(store.capForm.type).toBe('Added Invest')

    store.capForm.direction = 'OUT'
    await nextTick()
    expect(store.capForm.type).toBe('Shop Expense')

    store.capForm.type = 'Owner Withdraw'
    store.capForm.direction = 'IN'
    await nextTick()
    expect(store.capForm.type).toBe('Added Invest')

    store.capForm.type = 'Initial Invest'
    store.capForm.direction = 'OUT'
    await nextTick()
    expect(store.capForm.type).toBe('Shop Expense')

    store.capForm.direction = 'IN'
    await nextTick()
    expect(store.capForm.type).toBe('Added Invest')
  })

  it('preserves historical card unitRate on saved dates while unsaved dates use updated Settings price', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    const card = store.db.settings.find((s) => s.itemId === 'CARD_GP_29')
    expect(card).toBeTruthy()
    const origPrice = card.unitPrice

    // Load saved historical date (2026-12-06)
    store.selectedDate = '2026-12-06'
    await Promise.resolve()
    const savedDetail = store.db.details.find(
      (d) => d.date === '2026-12-06' && d.itemId === 'CARD_GP_29'
    )
    expect(savedDetail).toBeTruthy()
    const savedRate = Number(savedDetail.unitRate)
    const beforeCardsTotal = store.liveCardsTotal

    // Update Settings price
    card.unitPrice = origPrice + 10
    await Promise.resolve()

    // Historical saved date keeps its saved rate & total
    expect(store.cardRateFor(card)).toBe(savedRate)
    expect(store.liveCardsTotal).toBe(beforeCardsTotal)

    // Unsaved future date picks up the new Settings price and stays reactive without switching dates
    store.selectedDate = '2027-01-15'
    await Promise.resolve()
    store.formCardQty.CARD_GP_29 = 2
    expect(store.cardRateFor(card)).toBe(origPrice + 10)
    expect(store.liveCardsTotal).toBe(2 * (origPrice + 10))

    card.unitPrice = origPrice + 20
    await Promise.resolve()
    expect(store.cardRateFor(card)).toBe(origPrice + 20)
    expect(store.liveCardsTotal).toBe(2 * (origPrice + 20))
  })

  it('tracks saving and savingLabel during mutations and clears before opening error dialogs', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, 'https://example.com/exec')
    let resolveReq
    let rejectReq
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveReq = resolve
          })
      )
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectReq = reject
          })
      )

    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    // 1. addCapital success lifecycle
    store.capForm.amount = 500
    const addPromise = store.addCapital()
    expect(store.saving).toBe(true)
    expect(store.savingLabel).toBe('লেনদেন যোগ হচ্ছে…')

    resolveReq({
      ok: true,
      json: async () => ({
        ok: true,
        data: { config: { Shop_Name: 'Test' }, settings: [], capital: [], details: [], journal: [] }
      })
    })
    await addPromise
    expect(store.saving).toBe(false)
    expect(store.savingLabel).toBe('')

    // 2. saveClosing failure clears saving state BEFORE opening confirm/error dialog
    let savingWhenDialogOpened = null
    let labelWhenDialogOpened = null
    const dlg = document.createElement('dialog')
    dlg.open = false
    dlg.returnValue = ''
    dlg.showModal = function () {
      savingWhenDialogOpened = store.saving
      labelWhenDialogOpened = store.savingLabel
      this.open = true
      this.dispatchEvent(new Event('close'))
    }
    dlg.close = function () {
      this.open = false
    }
    store.dialogRefs.confirm = dlg

    const savePromise = store.saveClosing()
    expect(store.saving).toBe(true)
    expect(store.savingLabel).toBe('দৈনিক হিসাব সেভ হচ্ছে…')

    rejectReq(new Error('Network down'))
    await savePromise

    expect(savingWhenDialogOpened).toBe(false)
    expect(labelWhenDialogOpened).toBe('')
    expect(store.saving).toBe(false)
    expect(store.savingLabel).toBe('')
    expect(store.confirmState.title).toBe('Error')
    fetchSpy.mockRestore()
  })

  it('guards install popup and refreshLive while a save is active', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, 'https://example.com/exec')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    // Install popup does not open while saving dialog is open
    const installDlg = document.createElement('dialog')
    installDlg.open = false
    installDlg.showModal = vi.fn(() => {
      installDlg.open = true
    })
    const savingDlg = document.createElement('dialog')
    savingDlg.open = true
    store.dialogRefs.install = installDlg
    store.dialogRefs.saving = savingDlg
    store.showInstallPopupOnce(false)
    expect(installDlg.showModal).not.toHaveBeenCalled()

    // refreshLive skips fetching while saving is true
    store.saving = true
    await store.refreshLive()
    expect(fetchSpy).not.toHaveBeenCalled()

    store.saving = false
    fetchSpy.mockRestore()
  })
})
