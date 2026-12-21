# বিসমিল্লাহ টেলিকম (Daily Shop Journal)

Daily closing, MFS wallet, SIM flexiload, minute scratch card, and capital In/Out journal backed by Google Sheets + Google Apps Script (`apps-script/Code.gs`), built with **Vue 3 SFC**, **Vite**, **Bootstrap 5**, **Font Awesome**, and **pnpm**.

**Live App (GitHub Pages):** `https://root-96.github.io/shohag-shop-journal/`
**Release History:** See [`CHANGELOG.md`](CHANGELOG.md).

## Project Structure
- `src/components/` — Vue 3 SFC tabs, chrome, and native `<dialog>` / `[popover="manual"]` UI
- `src/composables/` — Modular reactive stores (`useUi`, `useAuthSync`, `useJournal`, `useCapital`, `useSettings`, `useAppStore`)
- `src/utils/` — Pure, testable helpers (`date`, `format`, `ledger`, `constants`, `storage`, `browser`, `demo`)
- `public/` — Icons, favicons, `manifest.webmanifest`, and network-only `sw.js`
- `apps-script/Code.gs` — Google Apps Script backend (POST-only API)
- `tests/` — Vitest unit and store integration tests

## 1. Local Development, Testing & Deploy

```powershell
pnpm install       # Install dependencies
pnpm run dev       # Start Vite dev server (Local Demo PIN: 1234)
pnpm test          # Run Vitest test suite
pnpm run build     # Build production bundle into dist/
pnpm run deploy    # Build locally and publish dist/ to gh-pages branch
```

On public hosting, the app runs strictly live-only (`cache: 'no-store'`) with zero ledger data cached in `localStorage` or Service Worker CacheStorage. Local Demo mode (PIN: `1234`) is enabled only on `localhost`.

## 2. Live Google Sheet & Daily PIN

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Paste the contents of [`apps-script/Code.gs`](apps-script/Code.gs) into `Code.gs` and save.
3. **Daily PIN (`App_PIN`):** Stored privately in `Settings!I5:J5` — unlocks for **1 day** per browser and can be updated anytime in the `সেটিংস` tab.
4. Deploy (or update your existing deployment) as Web App (**Execute as:** `Me`, **Who has access:** `Anyone`).

## 3. Install as Android App (PWA)

- Includes `manifest.webmanifest`, 192×192 / 512×512 / maskable icons (`public/icons/icon-*.png`), and a strictly **network-only** service worker (`public/sw.js`) with zero offline caching of sensitive ledger data.
- On Android Chrome, open `https://root-96.github.io/shohag-shop-journal/` and tap **Install App** (or Chrome's **⋮ → Install app / Add to Home screen**).
