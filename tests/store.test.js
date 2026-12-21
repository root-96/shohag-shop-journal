import { beforeEach, describe, expect, it, vi } from 'vitest'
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
})
