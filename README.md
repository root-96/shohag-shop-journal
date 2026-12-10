# Shohag Shop Journal

Daily closing, MFS wallet, SIM flexiload, minute scratch card, and capital In/Out journal backed by Google Sheets + Google Apps Script (`code.js`) with a mobile-first Vue 3 + Bootstrap 5 CSS front end.

**Live App (GitHub Pages):** `https://root-96.github.io/shohag-shop-journal/`

## Stack & Security
- **Front end:** Vue 3, VueUse, Day.js, Bootstrap 5 CSS, and Font Awesome (all third-party CDN assets pinned with SHA-384 Subresource Integrity, `crossorigin="anonymous"`, and `referrerpolicy="no-referrer"`).
- **Platform UI:** Native `<dialog>` modals (with backdrop scroll lock & light-dismiss) and native `[popover="manual"]` status toasts, plus `@container` responsive stacked ledger tables on mobile.
- **Transport:** All backend calls (`bootstrap`, `saveClosing`, `addCapital`, `deleteCapital`, `saveSettings`) use `POST` with `cache: 'no-store'` and `AbortSignal.timeout(15000)` so the PIN never appears in `GET` URLs.

## 1. Run Locally

```powershell
python -m http.server 8080
```

Open `http://localhost:8080` in your browser. By default, the app connects to the deployed Google Apps Script Web App (`Google Sheet` mode). On public hosting, it runs strictly live-only (`cache: 'no-store'`) with zero ledger data persisted in `localStorage`. Local Demo mode (PIN: `1234`) is enabled only on `localhost`.

## 2. Live Google Sheet & Daily PIN

1. Open your Google Sheet (`shohag-shop-journal`) → **Extensions → Apps Script**.
2. Paste the contents of [`code.js`](code.js) into `Code.gs` and save.
3. **Daily PIN (`App_PIN`):** Stored privately in your Google Sheet at `Settings!I5:J5` and validated server-side by `code.js`. The app verifies the PIN **once per day** per browser and lets you update it anytime in the `সেটিংস` tab.
4. Deploy as Web App (**Execute as:** `Me`, **Who has access:** `Anyone`).
