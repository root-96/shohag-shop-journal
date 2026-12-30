# Changelog

All notable changes to **Shohag Shop Journal** are documented in this file.

## [v2.1.3] - 2026-12-31
### Added & Improved
- **Full-Screen Saving Overlay (`SavingDialog`):** Added a non-dismissible native modal `<dialog>` (`closedby="none"`, `@cancel.prevent`) across all write/mutation actions (`saveClosing`, `addCapital`, `deleteCapital`, `saveSettings`, `addSettingItem`, `updateAppPin`, `connectSheet`) with action-specific Bengali status labels, mobile keyboard blur on open, and closing before showing success toasts or error dialogs.
- **In-Flight Save Guards:** Disabled `Add Item`, capital delete, TopBar sync, and `SyncDialog` demo actions while saving; skipped `refreshLive()` and deferred the one-time PWA install popup during active saves; warned on `beforeunload` while a save is in progress.
- **Local Demo Delay:** Added `LOCAL_DEMO_DELAY_MS` (`650ms` for writes, `350ms` for PIN unlock) so progress indicators are clearly visible in Local Demo mode while remaining instant in Vitest.

## [v2.1.2] - 2026-12-31
### Fixed & Improved
- **Line-Total Fallback:** Added `detailLineTotal()` fallback (`qty × unitRate`) in `computeJournalRows()` when a detail row's `lineTotal` is missing or `0`.
- **Historical Card Rates:** Preserved per-date saved card `unitRate` via `formCardRates` / `cardRateFor()` on saved dates while keeping unsaved dates reactive to `Settings` price updates.
- **Capital Direction Sync:** Auto-switches `capForm.type` when toggling `capForm.direction` (`OUT` + `Initial Invest`/`Added Invest` → `Shop Expense`; `IN` + `Owner Withdraw`/`Shop Expense` → `Added Invest`).
- **Backdated Journal Safety (Apps Script):** Updated `saveClosing_()` to keep `Daily_Journal` chronologically sorted on backdated inserts (using row-2 safe `insertRowAfter(2)` so `Dashboard` ranges never shift past the first entry) and added `ensureJournalFormulas_()` to copy missing `B:D`/`F:K` formulas and maintain column `K` delta formulas.

## [v2.1.1] - 2026-12-24
### Improved (Android Mobile UX, Touch Targets & Layout Polish)
- **Text Scaling & Safe Areas:** Added `<meta name="text-scale" content="scale">`, `font-size-adjust: from-font`, `text-wrap: balance` on headings, `overflow-wrap: break-word` on `body`, `scroll-padding-top`/`scroll-padding-bottom` on `html`, and `env(safe-area-inset-*)` insets on `.topbar`, `.mobile-save-dock`, and `.app-toast`.
- **Touch Targets & Performance:** Added `touch-action: manipulation` on interactive controls, `content-visibility: auto` on `.ledger-row`, `min-height: 100dvh` on `.pin-gate`, and `@media (pointer: coarse)` hit areas (40×40px `.qty-stepper-btn`, expanded `::after` tap target on `.icon-action-btn`, compact `38×38px` `.topbar .btn-sm`, `36px` `.cat-scroller` pills).
- **Single-Row Mobile Header, Tabs & Settings:** Made `TopBar` single-row at `390px` (compact sync icon button on narrow screens, `translate="no"` on shop name), converted `AppTabs` into a `<nav>` + hidden-scrollbar `.tab-scroller` fitted cleanly on one row at `390px`, added `.cat-scroller` + responsive `.settings-actions` / `.settings-search`, removed eager `autofocus` on `#pin-login`, and replaced `...` with `…`.
- **Unsaved Changes Guard:** Added `hasUnsavedDaily` and `hasUnsavedSettings` computeds with a `beforeunload` warning while unlocked.

## [v2.1.0] - 2026-12-24
### Changed
- **Shared UI & Input Standards (`AGENTS.md`):**
  - Left-aligned all numeric inputs (`type="number"`, `inputmode="decimal"`, `inputmode="numeric":not(.pin-input)`), keeping `.pin-input` centered.
  - Added `isZeroValue()` and `.input-zero` (`--input-zero-ink`) to render numeric `0` values in muted gray (including on `:focus` and when combined with `.input-dirty`), while blank inputs keep the `"0"` placeholder.
  - Added amber `.input-dirty` highlighting (`--dirty-bg`, `--dirty-border`, `--dirty-ink`) comparing persisted editable fields against their saved/initial baselines across Daily Closing (including `copyPreviousDay`), Capital In/Out, Settings (items, new item, PIN), and the Google Sheet Sync modal until saved, reverted, or reloaded.
  - Ensured `[aria-invalid="true"]` overrides `.input-dirty`, synced `draftPin` on `applyPinUnlock()` to avoid false-positive dirty highlights, and imported `isZeroValue` directly in components.

## [v2.0.2] - 2026-12-24
### Fixed
- **Midnight Date Rollover & Expiry Cleanup:** Automatically advances `selectedDate` and `capForm.date` across midnight when they match the previous day (preserving explicitly selected historical dates) and clears in-memory ledger data when a session expires.
- **Submit & Sync Guards:** Added in-flight guards to prevent duplicate saves/submissions on rapid Enter presses, checked HTTP response status before parsing JSON, validated Web App URLs before persisting them in `connectSheet()`, and cleared `draftPin` on `lockNow()`.
- **Date Picker, Dialog & Value Safety:** Protected `DateStepper` against clearing to an empty date string on Android Chrome, fixed re-entrant `showDialog()` listener handling, and clamped negative balances/quantities/prices to `0` on live totals and saves.

### Changed
- **Vue 3.5+ & Standards Compliance:** Adopted `shallowRef()`, `markRaw()` for DOM refs, cached `computed` visible lists and category counts, `useTemplateRef()` with `onUnmounted` cleanup, `defineModel()` and reactive props destructure, non-mutating `.toSorted()`, direct formatter imports, skip link to `#main-content`, matching `aria-controls` / `panel-*` tab IDs, single `DateStepper` labels, consistent ARIA button states, and stylesheet classes replacing static inline styles.

## [v2.0.1] - 2026-12-21
### Changed
- **Refactor & Clean Code:** Switched `useAppStore()` to `reactive()` (removing `.value` noise across templates), extracted shared `BrandIcon`, `DateStepper`, `MobileViewToggle`, and `ThemeToggleButton` components, unified capital summation/sorting and collision-safe item ID helpers in `src/utils/ledger.js`, made `addSettingItem()` atomic on failure, reused session helpers, guarded `installPwa()`, and added `onUnmounted` listener cleanup.
- **Theme Polish:** Unified Bootstrap controls, links, switches, and badges under a single Bengal-teal accent and refined dark mode to a balanced soft-slate palette (`#161B22` canvas / `#1E242D` cards / `#262D38` inputs).

## [v2.0.0] - 2026-12-21
### Changed
- **Vue 3 SFC + Vite + pnpm Rebuild:** Rebuilt the app into modular Vue 3 Single File Components (`src/components/`, `src/composables/`, `src/utils/`), moved static PWA assets/icons to `public/` and Apps Script backend to `apps-script/Code.gs`, bundled `vue`, `bootstrap`, and `@fortawesome/fontawesome-free` locally with Vite (zero JS/CSS CDN dependencies), added Vitest unit/store tests (`tests/`), and switched GitHub Pages deployment to local build + `gh-pages -d dist`.

## [v1.8.4] - 2026-12-20
### Changed
- Updated shop name to `বিসমিল্লাহ টেলিকম` across Google Sheet, web UI, and PWA manifest.

## [v1.8.3] - 2026-12-20
### Changed
- Cleaned up session handling and documentation.

## [v1.8.2] - 2026-12-20
### Fixed
- **Strict `dd/mm/yyyy` Date Formatting:** Hardened `fmtDate()` to parse ISO `YYYY-MM-DD` strings deterministically into `DD/MM/YYYY` without locale/timezone day-month swapping, and verified all visible UI date surfaces use `dd/mm/yyyy`.

## [v1.8.1] - 2026-12-15
### Fixed & Hardened
- **Historical Inactive Items (#5):** Deactivated MFS/SIM/Card items that still hold saved non-zero balances on an older date now continue appearing on that date (tagged `Inactive`) so historical totals in Daily Closing stay consistent with Reports.
- **PWA Dark Launch Splash (#11):** Aligned `manifest.webmanifest` `background_color` with `#0D3B36` (`theme_color`) to avoid bright launch flashes on Android in dark mode.
- **GET API Hardening (#12):** Disabled legacy `?action=...&pin=...` handling in Apps Script `doGet()` (`POST` required).
- **Dark Select Polish (#13):** Enforced single-chevron rendering on `<select class="form-select">` in dark mode.

## [v1.8.0] - 2026-12-15
### Added
- **Mobile Cards / Table View Toggle:** Restored stacked card layout as the default on mobile viewports (`< 680px` container) and added a compact **Table / Cards** toggle button on both the Daily Journal and Capital In/Out sections that remembers your choice across sessions (`ssj_mobile_table_view`) and adapts to light/dark themes.

## [v1.7.1] - 2026-12-15
### Fixed
- Switched Bengali UI font from `Hind Siliguri` to `Noto Sans Bengali` to resolve the malformed Bengali digit `১` (`U+09E7`) glyph across regular/medium/semi-bold weights.

## [v1.7.0] - 2026-12-15
### Added
- **Dark Mode:** Automatic system dark mode detection (`<meta name="color-scheme" content="light dark">`, FOUC-prevention head script, CSS `light-dark()` + `prefers-color-scheme` tokens, and Bootstrap 5.3 `[data-bs-theme="dark"]` harmonization), quick Light/Dark toggle in the top bar and lock screen, and a 3-state `System / Light / Dark` theme control in `সেটিংস`.

## [v1.6.0] - 2026-12-15
### Changed
- **Numeric Inputs:** Left-aligned numeric inputs (`text-align: left`), used blank (`''`) for zero values with native `placeholder="0"` (hidden while focused, while `saveClosing()` continues converting blanks to `0`), hid number spinner arrows, and disabled mouse-wheel value changes on focused number fields.
- **Date Pickers:** Added a `Today` badge beside both Daily Closing and Capital In/Out date pickers, and added `<` / `>` day-stepper buttons to the Capital In/Out date input.
- **Navigation Order:** Moved `ইনভেস্ট / খরচ` one position left (`দৈনিক হিসাব` → `ইনভেস্ট / খরচ` → `রিপোর্ট` → `সেটিংস`).
- **Mobile Tables:** Restored standard horizontally scrollable `<table>` layout on mobile viewports for both the Report (Daily Journal) and Capital In/Out tables.

## [v1.5.3] - 2026-12-11
### Changed
- Removed the `Changelog` link from the **Google Sheet Sync** popup (`#connectModal`).

## [v1.5.2] - 2026-12-11
### Changed
- Simplified PIN screen copy and Sync modal details.

## [v1.5.1] - 2026-12-11
### Added
- **One-Time PWA Install Popup:** Added an automatic native `<dialog>` install prompt (`#installModal`) shown strictly once per browser (`ssj_install_prompt_seen_v1`) when not already installed in standalone mode, supporting both `beforeinstallprompt` one-tap install and browser-specific fallback instructions.

## [v1.5.0] - 2026-12-10
### Added
- **Version Display in Sync Modal:** Displayed app version (`v1.5.0`), release date, and changelog link inside the **Google Sheet Sync** popup (`#connectModal`).
- **Android PWA Installability:** Added `manifest.webmanifest`, network-only `sw.js` (strictly zero caching of sensitive ledger data), 192×192 / 512×512 / maskable 512×512 app icons (`icons/icon-*.png`), and an in-app Android **Install App** trigger via `beforeinstallprompt`.
- **Release History:** Created `CHANGELOG.md` tracking all project versions.

## [v1.4.0] - 2026-12-10
### Changed
- **Modern Web Guidance Modernization:** Replaced Bootstrap JS and SweetAlert2 with native `<dialog>` modals (`closedby="any"` + Safari fallback + `overscroll-behavior: contain`) and native `[popover="manual"]` status toasts.
- **Security & Transport:** Added SHA-384 Subresource Integrity (`integrity`), `crossorigin="anonymous"`, and `referrerpolicy="no-referrer"` on all third-party CDN assets; switched `bootstrap` and `verifyPin` backend calls to `POST` with `AbortSignal.timeout(15000)`.
- **Accessibility & Responsive Layout:** Added keyboard-navigable `role="tablist"` tabs, accessible `<table class="table">` headers/captions, `<search>` landmark in Settings, Show/Hide PIN toggle, `autocomplete`/`inputmode`/`enterkeyhint` attributes, ES2023 `toSorted()`/`toReversed()`, and `@container (width < 600px)` stacked mobile tables.

## [v1.3.0] - 2026-12-06
### Changed
- **Live-Only Sensitive Data Policy:** Removed client-side `localStorage` caching of Google Sheet data on public hosts and enforced `cache: 'no-store'` on all requests, paired with a live loading screen and manual Refresh button.
- **Public Host Hardening:** Disabled Local Demo mode outside `localhost` (`IS_LOCALHOST` guard).

## [v1.2.0] - 2026-12-06
### Added
- **Favicon & App Touch Icons:** Designed custom Bengal-green ledger + `৳` icon set (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`).

## [v1.1.0] - 2026-12-06
### Added
- **Brand Icons:** Added 19 official 96×96 PNG icons in `icons/` for Bangladeshi MFS providers and telecom operators.
- **Date Formatting:** Standardized date display to `DD/MM/YYYY` across the Daily Closing picker, Daily Journal report, and Capital In/Out ledger.

## [v1.0.0] - 2026-12-06
### Added
- **Initial Release:** Built 5-tab Google Sheet (`Dashboard`, `Daily_Journal`, `Daily_Details`, `Capital_In_Out`, `Settings`), Google Apps Script API (`code.js`), mobile-first Vue 3 + Bootstrap 5 UI, once-a-day PIN lock screen, and GitHub Pages deployment.
