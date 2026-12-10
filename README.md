# Shohag Shop Journal

Daily closing, MFS wallet, SIM flexiload, minute scratch card, and capital In/Out journal backed by Google Sheets + Google Apps Script (`code.js`) with a mobile-first Vue 3 + Bootstrap 5 CSS front end.

**Live App (GitHub Pages):** `https://root-96.github.io/shohag-shop-journal/`
**Release History:** See [`CHANGELOG.md`](CHANGELOG.md).

## Stack & Security
- **Front end:** Vue 3, VueUse, Day.js, Bootstrap 5 CSS, and Font Awesome (all third-party CDN assets pinned with SHA-384 Subresource Integrity, `crossorigin="anonymous"`, and `referrerpolicy="no-referrer"`).
- **Platform UI:** Native `<dialog>` modals (with backdrop scroll lock & light-dismiss) and native `[popover="manual"]` status toasts, plus `@container` responsive stacked ledger tables on mobile.
- **Transport:** All backend calls (`bootstrap`, `saveClosing`, `addCapital`, `deleteCapital`, `saveSettings`) use `POST` with `cache: 'no-store'` and `AbortSignal.timeout(15000)` so the PIN never appears in `GET` URLs.

## 1. Run Locally

```powershell
python -m http.server 8080
```

Open `http://localhost:8080` in your browser. By default, the app connects to the deployed Google Apps Script Web App (`Google Sheet` mode). On public hosting, it runs strictly live-only (`cache: 'no-store'`) with zero ledger data persisted in `localStorage`. Local Demo mode (Daily PIN: `1234`, Master PIN: `9999`) is enabled only on `localhost`.

## 2. Live Google Sheet & PIN Modes

1. Open your Google Sheet (`shohag-shop-journal`) → **Extensions → Apps Script**.
2. Paste the contents of [`code.js`](code.js) into `Code.gs` and save.
3. **Daily PIN (`App_PIN`):** Stored privately in `Settings!I5:J5` — unlocks for **1 day** per browser and can be updated anytime in the `সেটিংস` tab.
4. **Admin Master PIN (`Master_PIN`):** Stored privately in `Settings!I6:J6` — unlocks silently for **1 month** per browser (intentionally omitted from all user-facing UI text).
5. Deploy (or update your existing deployment) as Web App (**Execute as:** `Me`, **Who has access:** `Anyone`).

## 3. Install as Android App (PWA)

- Includes `manifest.webmanifest`, 192×192 / 512×512 / maskable icons (`icons/icon-*.png`), and a strictly **network-only** service worker (`sw.js`) with zero offline caching of sensitive ledger data.
- On Android Chrome, open `https://root-96.github.io/shohag-shop-journal/` and tap **Install App** (inside the **Google Sheet Sync** popup or Chrome's **⋮ → Install app / Add to Home screen**).
