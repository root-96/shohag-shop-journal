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
    expect(store.themePref.value).toBe('system')
    store.toggleTheme()
    expect(store.themePref.value).toBe('dark')
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe('dark')
    expect(document.documentElement.dataset.bsTheme).toBe('dark')

    store.toggleTheme()
    expect(store.themePref.value).toBe('system')
    expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBeNull()
    expect(document.querySelector('meta[name="color-scheme"]').content).toBe('light dark')

    // Mobile table view toggle persists
    expect(store.mobileTableView.value).toBe('cards')
    store.toggleMobileTableView()
    expect(store.mobileTableView.value).toBe('table')
    expect(localStorage.getItem(STORAGE_KEYS.MOBILE_TABLE_VIEW)).toBe('table')
  })

  it('handles Local Demo unlock, lock, and extended unlockDays silently', async () => {
    localStorage.setItem(STORAGE_KEYS.API_URL, '')
    const { useAppStore } = await import('../src/composables/useAppStore.js')
    const store = useAppStore()

    store.applyPinUnlock('1234', { unlockDays: 30 })
    expect(store.isUnlocked.value).toBe(true)
    expect(store.pinSessionDays.value).toBe(30)
    expect(store.pinExpiresOn.value > store.today.value).toBe(true)

    store.lockNow()
    expect(store.isUnlocked.value).toBe(false)
    expect(localStorage.getItem(STORAGE_KEYS.VERIFIED_PIN)).toBeNull()
  })
})
