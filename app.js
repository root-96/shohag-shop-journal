(() => {
  const { createApp, ref, reactive, computed, watch, onMounted, nextTick } = Vue;
  const { useStorage, useOnline, useClipboard } = VueUse;
  // Unwraps Vue reactive Proxy wrappers safely (structuredClone throws DataCloneError on Proxies)
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbwoUHCj43tnos5YlHTy5dVlaLvXkGvayd3wo-dvzNHE8e7BdANQFlkW6Hfe8mxYj6E42A/exec';
  const APP_VERSION = 'v1.8.2';
  const APP_RELEASE_DATE = '20/12/2026';
  const IS_LOCALHOST = ['localhost', '127.0.0.1', '::1', ''].includes(window.location.hostname);
  const EMPTY_DB = { config: { Shop_Name: 'Shohag Shop', Currency: '৳', Timezone: 'Asia/Dhaka' }, settings: [], capital: [], details: [], journal: [] };

  // 1-to-1 mirror of Google Sheet Settings + 2 sample days (localhost demo only)
  const SEED_DB = {
    config: { Shop_Name: 'Shohag Shop', Currency: '৳', Timezone: 'Asia/Dhaka', App_PIN: '1234', Master_PIN: '9999' },
    settings: [
      { itemId: 'MFS_BKASH', category: 'MFS', displayName: 'বিকাশ (bKash)', unitPrice: 1, active: true, sortOrder: 1, note: 'BRAC Bank / bKash Ltd' },
      { itemId: 'MFS_NAGAD', category: 'MFS', displayName: 'নগদ (Nagad)', unitPrice: 1, active: true, sortOrder: 2, note: 'Bangladesh Post Office' },
      { itemId: 'MFS_ROCKET', category: 'MFS', displayName: 'রকেট (Rocket)', unitPrice: 1, active: true, sortOrder: 3, note: 'Dutch-Bangla Bank PLC' },
      { itemId: 'MFS_UPAY', category: 'MFS', displayName: 'উপায় (upay)', unitPrice: 1, active: true, sortOrder: 4, note: 'UCB Fintech (UCB PLC)' },
      { itemId: 'MFS_MCASH', category: 'MFS', displayName: 'এমক্যাশ (mCash)', unitPrice: 1, active: false, sortOrder: 5, note: 'Islami Bank Bangladesh PLC' },
      { itemId: 'MFS_TAP', category: 'MFS', displayName: 'ট্যাপ (tap)', unitPrice: 1, active: false, sortOrder: 6, note: 'Trust Axiata Pay (Trust Bank)' },
      { itemId: 'MFS_MYCASH', category: 'MFS', displayName: 'মাইক্যাশ (MYCash)', unitPrice: 1, active: false, sortOrder: 7, note: 'Mercantile Bank PLC' },
      { itemId: 'MFS_FIRSTCASH', category: 'MFS', displayName: 'ফার্স্টক্যাশ (FirstCash / SureCash)', unitPrice: 1, active: false, sortOrder: 8, note: 'First Security Islami Bank PLC' },
      { itemId: 'MFS_OKWALLET', category: 'MFS', displayName: 'ওকে ওয়ালেট (OK Wallet)', unitPrice: 1, active: false, sortOrder: 9, note: 'One Bank PLC' },
      { itemId: 'MFS_TELECASH', category: 'MFS', displayName: 'টেলিক্যাশ (TeleCash)', unitPrice: 1, active: false, sortOrder: 10, note: 'Southeast Bank PLC' },
      { itemId: 'MFS_RUPALICASH', category: 'MFS', displayName: 'রূপালী ক্যাশ (Rupali Cash)', unitPrice: 1, active: false, sortOrder: 11, note: 'Rupali Bank PLC' },
      { itemId: 'MFS_ISLAMICWALLET', category: 'MFS', displayName: 'ইসলামিক ওয়ালেট (Islamic Wallet)', unitPrice: 1, active: false, sortOrder: 12, note: 'Al-Arafah Islami Bank PLC' },
      { itemId: 'MFS_MEGHNAPAY', category: 'MFS', displayName: 'মেঘনা পে (Meghna Pay)', unitPrice: 1, active: false, sortOrder: 13, note: 'Meghna Bank PLC' },
      { itemId: 'SIM_GP', category: 'SIM', displayName: 'GP (গ্রামীণফোন)', unitPrice: 1, active: true, sortOrder: 14, note: 'Grameenphone flexiload SIM' },
      { itemId: 'SIM_ROBI', category: 'SIM', displayName: 'Robi (রবি)', unitPrice: 1, active: true, sortOrder: 15, note: 'Robi Axiata flexiload SIM' },
      { itemId: 'SIM_AIRTEL', category: 'SIM', displayName: 'Airtel (এয়ারটেল)', unitPrice: 1, active: true, sortOrder: 16, note: 'Airtel (Robi Axiata) flexiload SIM' },
      { itemId: 'SIM_BL', category: 'SIM', displayName: 'BL (বাংলালিংক)', unitPrice: 1, active: true, sortOrder: 17, note: 'Banglalink flexiload SIM' },
      { itemId: 'SIM_TELETALK', category: 'SIM', displayName: 'Teletalk (টেলিটক)', unitPrice: 1, active: true, sortOrder: 18, note: 'Teletalk Bangladesh flexiload SIM' },
      { itemId: 'SIM_SKITTO', category: 'SIM', displayName: 'Skitto (স্কিটো)', unitPrice: 1, active: false, sortOrder: 19, note: 'GP digital SIM (if tracked separately)' },
      { itemId: 'CARD_GP_19', category: 'CARD', displayName: 'GP ১৯৳ মিনিট কার্ড', unitPrice: 19, active: false, sortOrder: 20, note: '~25 Min, 1 Day' },
      { itemId: 'CARD_GP_29', category: 'CARD', displayName: 'GP ২৯৳ মিনিট কার্ড', unitPrice: 29, active: true, sortOrder: 21, note: '~40-45 Min, 1-2 Days' },
      { itemId: 'CARD_GP_39', category: 'CARD', displayName: 'GP ৩৯৳ মিনিট কার্ড', unitPrice: 39, active: true, sortOrder: 22, note: '~60 Min, 1-3 Days' },
      { itemId: 'CARD_GP_49', category: 'CARD', displayName: 'GP ৪৯৳ মিনিট কার্ড', unitPrice: 49, active: false, sortOrder: 23, note: '~68-75 Min, 2-3 Days' },
      { itemId: 'CARD_GP_69', category: 'CARD', displayName: 'GP ৬৯৳ মিনিট কার্ড', unitPrice: 69, active: false, sortOrder: 24, note: '~90-100 Min, 3-7 Days' },
      { itemId: 'CARD_GP_99', category: 'CARD', displayName: 'GP ৯৯৳ মিনিট কার্ড', unitPrice: 99, active: false, sortOrder: 25, note: '~130-145 Min, 7 Days' },
      { itemId: 'CARD_AIRTEL_19', category: 'CARD', displayName: 'Airtel ১৯৳ মিনিট কার্ড', unitPrice: 19, active: true, sortOrder: 26, note: '~20-25 Min, 1 Day' },
      { itemId: 'CARD_AIRTEL_29', category: 'CARD', displayName: 'Airtel ২৯৳ মিনিট কার্ড', unitPrice: 29, active: true, sortOrder: 27, note: '~35-44 Min, 1-2 Days' },
      { itemId: 'CARD_AIRTEL_39', category: 'CARD', displayName: 'Airtel ৩৯৳ মিনিট কার্ড', unitPrice: 39, active: false, sortOrder: 28, note: '~50-55 Min, 2-3 Days' },
      { itemId: 'CARD_AIRTEL_49', category: 'CARD', displayName: 'Airtel ৪৯৳ মিনিট কার্ড', unitPrice: 49, active: false, sortOrder: 29, note: '~55-70 Min, 2-3 Days' },
      { itemId: 'CARD_AIRTEL_69', category: 'CARD', displayName: 'Airtel ৬৯৳ মিনিট কার্ড', unitPrice: 69, active: false, sortOrder: 30, note: '~80-105 Min, 3-5 Days' },
      { itemId: 'CARD_ROBI_19', category: 'CARD', displayName: 'Robi ১৯৳ মিনিট কার্ড', unitPrice: 19, active: false, sortOrder: 31, note: '~20-25 Min, 1 Day' },
      { itemId: 'CARD_ROBI_29', category: 'CARD', displayName: 'Robi ২৯৳ মিনিট কার্ড', unitPrice: 29, active: false, sortOrder: 32, note: '~35-44 Min, 1-2 Days' },
      { itemId: 'CARD_ROBI_39', category: 'CARD', displayName: 'Robi ৩৯৳ মিনিট কার্ড', unitPrice: 39, active: false, sortOrder: 33, note: '~50-55 Min, 2-3 Days' },
      { itemId: 'CARD_ROBI_49', category: 'CARD', displayName: 'Robi ৪৯৳ মিনিট কার্ড', unitPrice: 49, active: false, sortOrder: 34, note: '~55-70 Min, 2-3 Days' },
      { itemId: 'CARD_ROBI_69', category: 'CARD', displayName: 'Robi ৬৯৳ মিনিট কার্ড', unitPrice: 69, active: false, sortOrder: 35, note: '~80-105 Min, 3-5 Days' },
      { itemId: 'CARD_BL_9', category: 'CARD', displayName: 'BL ৯৳ মিনিট কার্ড', unitPrice: 9, active: false, sortOrder: 36, note: '14 Min, 24 Hours' },
      { itemId: 'CARD_BL_14', category: 'CARD', displayName: 'BL ১৪৳ মিনিট কার্ড', unitPrice: 14, active: false, sortOrder: 37, note: '20 Min, 24 Hours' },
      { itemId: 'CARD_BL_19', category: 'CARD', displayName: 'BL ১৯৳ মিনিট কার্ড', unitPrice: 19, active: false, sortOrder: 38, note: '25 Min, 24 Hours' },
      { itemId: 'CARD_BL_29', category: 'CARD', displayName: 'BL ২৯৳ মিনিট কার্ড', unitPrice: 29, active: false, sortOrder: 39, note: '40-45 Min, 1-2 Days' },
      { itemId: 'CARD_BL_39', category: 'CARD', displayName: 'BL ৩৯৳ মিনিট কার্ড', unitPrice: 39, active: false, sortOrder: 40, note: '55-60 Min, 3 Days' },
      { itemId: 'CARD_BL_49', category: 'CARD', displayName: 'BL ৪৯৳ মিনিট কার্ড', unitPrice: 49, active: false, sortOrder: 41, note: '75 Min, 5 Days' },
      { itemId: 'CARD_BL_99', category: 'CARD', displayName: 'BL ৯৯৳ মিনিট কার্ড', unitPrice: 99, active: false, sortOrder: 42, note: '100 Min, 7 Days' },
      { itemId: 'CARD_TELETALK_15', category: 'CARD', displayName: 'Teletalk ১৫৳ মিনিট কার্ড/প্যাক', unitPrice: 15, active: false, sortOrder: 43, note: '23 Min, 3 Days (*111*7*1#)' },
      { itemId: 'CARD_TELETALK_34', category: 'CARD', displayName: 'Teletalk ৩৪৳ মিনিট কার্ড/প্যাক', unitPrice: 34, active: false, sortOrder: 44, note: '53 Min, 3 Days (*111*7*2#)' },
      { itemId: 'CARD_TELETALK_49', category: 'CARD', displayName: 'Teletalk ৪৯৳ মিনিট কার্ড/প্যাক', unitPrice: 49, active: false, sortOrder: 45, note: '75 Min, 5 Days (*111*7*4#)' },
      { itemId: 'CARD_TELETALK_69', category: 'CARD', displayName: 'Teletalk ৬৯৳ মিনিট কার্ড/প্যাক', unitPrice: 69, active: false, sortOrder: 46, note: '108 Min, 7 Days (*111*7*5#)' },
      { itemId: 'CARD_TELETALK_74', category: 'CARD', displayName: 'Teletalk ৭৪৳ মিনিট কার্ড/প্যাক', unitPrice: 74, active: false, sortOrder: 47, note: '116 Min, 10 Days (*111*7*6#)' },
      { itemId: 'CARD_TELETALK_91', category: 'CARD', displayName: 'Teletalk ৯১৳ মিনিট কার্ড/প্যাক', unitPrice: 91, active: false, sortOrder: 48, note: '143 Min, 7 Days (*111*7*3#)' }
    ],
    capital: [
      { txnId: 'CAP-003', date: '2026-12-06', direction: 'OUT', amount: 500, type: 'Shop Expense', channel: 'Cash', note: 'দোকান খরচ (Sample)', createdAt: '2026-12-06 16:30:00' },
      { txnId: 'CAP-002', date: '2026-12-06', direction: 'IN', amount: 20000, type: 'Added Invest', channel: 'bKash', note: 'পরে ইনভেস্ট যোগ (Sample)', createdAt: '2026-12-06 11:00:00' },
      { txnId: 'CAP-001', date: '2026-12-05', direction: 'IN', amount: 100000, type: 'Initial Invest', channel: 'Cash', note: 'শুরুর ক্যাশ ইনভেস্ট (Sample)', createdAt: '2026-12-05 09:00:00' }
    ],
    details: [
      { entryId: '2026-12-05_MFS_BKASH', date: '2026-12-05', category: 'MFS', itemId: 'MFS_BKASH', itemName: 'বিকাশ (bKash)', qty: 1, unitRate: 25500, lineTotal: 25500 },
      { entryId: '2026-12-05_MFS_NAGAD', date: '2026-12-05', category: 'MFS', itemId: 'MFS_NAGAD', itemName: 'নগদ (Nagad)', qty: 1, unitRate: 18200, lineTotal: 18200 },
      { entryId: '2026-12-05_MFS_ROCKET', date: '2026-12-05', category: 'MFS', itemId: 'MFS_ROCKET', itemName: 'রকেট (Rocket)', qty: 1, unitRate: 9400, lineTotal: 9400 },
      { entryId: '2026-12-05_MFS_UPAY', date: '2026-12-05', category: 'MFS', itemId: 'MFS_UPAY', itemName: 'উপায় (upay)', qty: 1, unitRate: 3500, lineTotal: 3500 },
      { entryId: '2026-12-05_SIM_GP', date: '2026-12-05', category: 'SIM', itemId: 'SIM_GP', itemName: 'GP (গ্রামীণফোন)', qty: 1, unitRate: 8500, lineTotal: 8500 },
      { entryId: '2026-12-05_SIM_ROBI', date: '2026-12-05', category: 'SIM', itemId: 'SIM_ROBI', itemName: 'Robi (রবি)', qty: 1, unitRate: 4200, lineTotal: 4200 },
      { entryId: '2026-12-05_SIM_AIRTEL', date: '2026-12-05', category: 'SIM', itemId: 'SIM_AIRTEL', itemName: 'Airtel (এয়ারটেল)', qty: 1, unitRate: 3800, lineTotal: 3800 },
      { entryId: '2026-12-05_SIM_BL', date: '2026-12-05', category: 'SIM', itemId: 'SIM_BL', itemName: 'BL (বাংলালিংক)', qty: 1, unitRate: 4600, lineTotal: 4600 },
      { entryId: '2026-12-05_SIM_TELETALK', date: '2026-12-05', category: 'SIM', itemId: 'SIM_TELETALK', itemName: 'Teletalk (টেলিটক)', qty: 1, unitRate: 1200, lineTotal: 1200 },
      { entryId: '2026-12-05_CARD_GP_29', date: '2026-12-05', category: 'CARD', itemId: 'CARD_GP_29', itemName: 'GP ২৯৳ মিনিট কার্ড', qty: 10, unitRate: 29, lineTotal: 290 },
      { entryId: '2026-12-05_CARD_GP_39', date: '2026-12-05', category: 'CARD', itemId: 'CARD_GP_39', itemName: 'GP ৩৯৳ মিনিট কার্ড', qty: 10, unitRate: 39, lineTotal: 390 },
      { entryId: '2026-12-05_CARD_AIRTEL_19', date: '2026-12-05', category: 'CARD', itemId: 'CARD_AIRTEL_19', itemName: 'Airtel ১৯৳ মিনিট কার্ড', qty: 10, unitRate: 19, lineTotal: 190 },
      { entryId: '2026-12-05_CARD_AIRTEL_29', date: '2026-12-05', category: 'CARD', itemId: 'CARD_AIRTEL_29', itemName: 'Airtel ২৯৳ মিনিট কার্ড', qty: 10, unitRate: 29, lineTotal: 290 },
      { entryId: '2026-12-06_MFS_BKASH', date: '2026-12-06', category: 'MFS', itemId: 'MFS_BKASH', itemName: 'বিকাশ (bKash)', qty: 1, unitRate: 41200, lineTotal: 41200 },
      { entryId: '2026-12-06_MFS_NAGAD', date: '2026-12-06', category: 'MFS', itemId: 'MFS_NAGAD', itemName: 'নগদ (Nagad)', qty: 1, unitRate: 21400, lineTotal: 21400 },
      { entryId: '2026-12-06_MFS_ROCKET', date: '2026-12-06', category: 'MFS', itemId: 'MFS_ROCKET', itemName: 'রকেট (Rocket)', qty: 1, unitRate: 10800, lineTotal: 10800 },
      { entryId: '2026-12-06_MFS_UPAY', date: '2026-12-06', category: 'MFS', itemId: 'MFS_UPAY', itemName: 'উপায় (upay)', qty: 1, unitRate: 4100, lineTotal: 4100 },
      { entryId: '2026-12-06_SIM_GP', date: '2026-12-06', category: 'SIM', itemId: 'SIM_GP', itemName: 'GP (গ্রামীণফোন)', qty: 1, unitRate: 7900, lineTotal: 7900 },
      { entryId: '2026-12-06_SIM_ROBI', date: '2026-12-06', category: 'SIM', itemId: 'SIM_ROBI', itemName: 'Robi (রবি)', qty: 1, unitRate: 4600, lineTotal: 4600 },
      { entryId: '2026-12-06_SIM_AIRTEL', date: '2026-12-06', category: 'SIM', itemId: 'SIM_AIRTEL', itemName: 'Airtel (এয়ারটেল)', qty: 1, unitRate: 3400, lineTotal: 3400 },
      { entryId: '2026-12-06_SIM_BL', date: '2026-12-06', category: 'SIM', itemId: 'SIM_BL', itemName: 'BL (বাংলালিংক)', qty: 1, unitRate: 4200, lineTotal: 4200 },
      { entryId: '2026-12-06_SIM_TELETALK', date: '2026-12-06', category: 'SIM', itemId: 'SIM_TELETALK', itemName: 'Teletalk (টেলিটক)', qty: 1, unitRate: 1100, lineTotal: 1100 },
      { entryId: '2026-12-06_CARD_GP_29', date: '2026-12-06', category: 'CARD', itemId: 'CARD_GP_29', itemName: 'GP ২৯৳ মিনিট কার্ড', qty: 7, unitRate: 29, lineTotal: 203 },
      { entryId: '2026-12-06_CARD_GP_39', date: '2026-12-06', category: 'CARD', itemId: 'CARD_GP_39', itemName: 'GP ৩৯৳ মিনিট কার্ড', qty: 8, unitRate: 39, lineTotal: 312 },
      { entryId: '2026-12-06_CARD_AIRTEL_19', date: '2026-12-06', category: 'CARD', itemId: 'CARD_AIRTEL_19', itemName: 'Airtel ১৯৳ মিনিট কার্ড', qty: 6, unitRate: 19, lineTotal: 114 },
      { entryId: '2026-12-06_CARD_AIRTEL_29', date: '2026-12-06', category: 'CARD', itemId: 'CARD_AIRTEL_29', itemName: 'Airtel ২৯৳ মিনিট কার্ড', qty: 8, unitRate: 29, lineTotal: 232 }
    ],
    journal: [
      { date: '2026-12-06', cashInHand: 21859, notes: 'Day 2 sample closing (+20k invest, -500 expense)', updatedAt: '2026-12-06 21:30:00' },
      { date: '2026-12-05', cashInHand: 20790, notes: 'Day 1 sample closing', updatedAt: '2026-12-05 22:00:00' }
    ]
  };

  const BRAND_COLORS = {
    BKASH: '#E2136E', NAGAD: '#F26522', ROCKET: '#8C3494', UPAY: '#0072BC',
    GP: '#0078CF', SKITTO: '#0284C7', ROBI: '#E11D48', AIRTEL: '#DC2626',
    BL: '#F59E0B', TELETALK: '#16A34A'
  };

  const KNOWN_ICONS = new Set([
    'bkash', 'nagad', 'rocket', 'upay', 'mcash', 'tap', 'mycash',
    'firstcash', 'okwallet', 'telecash', 'rupalicash', 'islamicwallet', 'meghnapay',
    'gp', 'robi', 'airtel', 'bl', 'teletalk', 'skitto'
  ]);

  createApp({
    setup() {
      const isOnline = useOnline();
      const { copy } = useClipboard();
      const apiUrl = useStorage('ssj_api_url_v2', DEFAULT_API_URL);
      const appPin = useStorage('ssj_app_pin', '');
      const pinVerifiedDate = useStorage('ssj_pin_verified_date', '');
      const pinExpiresOn = useStorage('ssj_pin_expires_on', '');
      const pinTier = useStorage('ssj_pin_tier', '');
      const verifiedPin = useStorage('ssj_verified_pin', '');
      if (!pinExpiresOn.value && pinVerifiedDate.value === dayjs().format('YYYY-MM-DD') && verifiedPin.value) {
        pinExpiresOn.value = pinVerifiedDate.value;
        pinTier.value = 'daily';
      }
      const isGasHosted = Boolean(window.google && window.google.script && window.google.script.run);
      const allowLocalDemo = IS_LOCALHOST;
      const localDb = allowLocalDemo ? useStorage('ssj_local_db_v1', clone(SEED_DB)) : ref(null);
      if (!allowLocalDemo) {
        try { localStorage.removeItem('ssj_local_db_v1'); } catch {}
        if (!apiUrl.value) apiUrl.value = DEFAULT_API_URL;
      }
      const effectiveApiUrl = computed(() => isGasHosted ? '' : (apiUrl.value || (allowLocalDemo ? '' : DEFAULT_API_URL)));
      const db = reactive(allowLocalDemo && !effectiveApiUrl.value ? clone(localDb.value) : clone(EMPTY_DB));
      const saving = ref(false);
      const loadingLive = ref(false);
      const syncing = ref(false);
      const activeTab = ref('daily');
      const selectedDate = ref(dayjs().format('YYYY-MM-DD'));
      const pinInput = ref('');
      const pinError = ref('');
      const pinChecking = ref(false);
      const showPin = ref(false);
      const newPin = ref('');
      const isUnlocked = computed(() => Boolean(verifiedPin.value) && Boolean(pinExpiresOn.value) && dayjs().format('YYYY-MM-DD') <= pinExpiresOn.value);
      const deferredInstallPrompt = ref(null);
      const installPromptSeen = useStorage('ssj_install_prompt_seen_v1', false);
      const installDialog = ref(null);
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
      const isStandalone = ref(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
      const canInstallPwa = computed(() => Boolean(deferredInstallPrompt.value) && !isStandalone.value);
      let installPopupTimer = null;

      const darkMql = window.matchMedia('(prefers-color-scheme: dark)');
      const systemTheme = ref(darkMql.matches ? 'dark' : 'light');
      const readStoredTheme = () => {
        try {
          const v = localStorage.getItem('color-scheme');
          return (v === 'light' || v === 'dark') ? v : 'system';
        } catch {
          return 'system';
        }
      };
      const themePref = ref(readStoredTheme());
      const resolvedTheme = computed(() => themePref.value === 'system' ? systemTheme.value : themePref.value);

      function applyTheme() {
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.content = themePref.value === 'system' ? 'light dark' : themePref.value;
        document.documentElement.dataset.bsTheme = resolvedTheme.value;
      }

      function setTheme(mode) {
        themePref.value = mode;
        try {
          if (mode === 'system') localStorage.removeItem('color-scheme');
          else localStorage.setItem('color-scheme', mode);
        } catch {}
        applyTheme();
      }

      function toggleTheme() {
        const target = resolvedTheme.value === 'dark' ? 'light' : 'dark';
        setTheme(target === systemTheme.value ? 'system' : target);
      }

      const mobileTableView = useStorage('ssj_mobile_table_view', 'cards');
      const toggleMobileTableView = () => {
        mobileTableView.value = mobileTableView.value === 'cards' ? 'table' : 'cards';
      };

      const connectDialog = ref(null);
      const confirmDialog = ref(null);
      const toastEl = ref(null);
      const toastState = reactive({ open: false, title: '', type: 'success' });
      const confirmState = reactive({ title: '', message: '', confirmText: 'OK', cancelText: '', danger: false });
      let toastTimer = null;

      const toastIcon = computed(() => {
        if (toastState.type === 'warning') return 'fa-triangle-exclamation text-warning';
        if (toastState.type === 'error') return 'fa-circle-xmark text-danger';
        if (toastState.type === 'info') return 'fa-circle-info text-primary';
        return 'fa-circle-check text-success';
      });

      function showToast(title, type = 'success') {
        toastState.title = title;
        toastState.type = type;
        toastState.open = true;
        clearTimeout(toastTimer);
        const el = toastEl.value;
        if (el && typeof el.showPopover === 'function') {
          try { if (!el.matches(':popover-open')) el.showPopover(); } catch {}
        }
        toastTimer = setTimeout(() => {
          toastState.open = false;
          if (el && typeof el.hidePopover === 'function') {
            try { if (el.matches(':popover-open')) el.hidePopover(); } catch {}
          }
        }, 2400);
      }

      function showDialog({ title, message, confirmText = 'ঠিক আছে', cancelText = '', danger = false }) {
        const dlg = confirmDialog.value;
        if (!dlg) return Promise.resolve(false);
        confirmState.title = title;
        confirmState.message = message;
        confirmState.confirmText = confirmText;
        confirmState.cancelText = cancelText;
        confirmState.danger = danger;
        return new Promise((resolve) => {
          const onClose = () => {
            const val = dlg.returnValue;
            dlg.returnValue = '';
            resolve(val === 'confirm');
          };
          dlg.addEventListener('close', onClose, { once: true });
          dlg.showModal();
        });
      }

      function openConnectModal() {
        connectDialog.value?.showModal();
      }

      function closeConnectModal() {
        const dlg = connectDialog.value;
        if (dlg && dlg.open) {
          dlg.close();
          dlg.returnValue = '';
        }
      }

      function showInstallPopupOnce() {
        if (installPromptSeen.value || isStandalone.value || isGasHosted) return;
        if (connectDialog.value?.open || confirmDialog.value?.open || installDialog.value?.open) return;
        installPromptSeen.value = true;
        installDialog.value?.showModal();
      }

      function closeInstallModal() {
        installPromptSeen.value = true;
        const dlg = installDialog.value;
        if (dlg && dlg.open) {
          dlg.close();
          dlg.returnValue = '';
        }
      }

      const formBalances = reactive({});
      const formCardQty = reactive({});
      const formCash = ref('');
      const formNotes = ref('');

      const capForm = reactive({
        date: dayjs().format('YYYY-MM-DD'),
        direction: 'IN',
        amount: null,
        type: 'Added Invest',
        channel: 'Cash',
        note: ''
      });

      const settingsFilter = ref('ALL');
      const settingsQuery = ref('');
      const newItem = reactive({ category: 'CARD', displayName: '', unitPrice: null, note: '' });
      const draftApiUrl = ref(effectiveApiUrl.value || DEFAULT_API_URL);
      const draftPin = ref(appPin.value);

      const tabs = [
        { id: 'daily', label: 'দৈনিক হিসাব', icon: 'fa-solid fa-pen-to-square' },
        { id: 'capital', label: 'ইনভেস্ট / খরচ', icon: 'fa-solid fa-coins' },
        { id: 'history', label: 'রিপোর্ট', icon: 'fa-solid fa-chart-line' },
        { id: 'settings', label: 'সেটিংস', icon: 'fa-solid fa-sliders' }
      ];
      const capitalTypes = ['Initial Invest', 'Added Invest', 'Owner Withdraw', 'Shop Expense'];
      const capitalChannels = ['Cash', 'bKash', 'Nagad', 'Rocket', 'upay', 'mCash', 'tap', 'Bank', 'Other MFS'];

      const shopName = computed(() => (db.config && db.config.Shop_Name) || 'Shohag Shop');
      const modeLabel = computed(() => isGasHosted ? 'Apps Script' : (effectiveApiUrl.value ? 'Google Sheet' : 'Local Demo'));

      const savedNonZeroIdsForDate = computed(() =>
        new Set(
          db.details
            .filter((d) => d.date === selectedDate.value && (Number(d.lineTotal) > 0 || (Number(d.qty) * Number(d.unitRate)) > 0))
            .map((d) => d.itemId)
        )
      );

      const activeByCategory = (cat) =>
        db.settings
          .filter((s) =>
            s.category === cat &&
            (s.active ||
              savedNonZeroIdsForDate.value.has(s.itemId) ||
              (cat === 'CARD' ? Number(formCardQty[s.itemId]) > 0 : Number(formBalances[s.itemId]) > 0))
          )
          .toSorted((a, b) => a.sortOrder - b.sortOrder);

      const brandColor = (itemId) => {
        const key = Object.keys(BRAND_COLORS).find((k) => itemId.includes(k));
        return key ? BRAND_COLORS[key] : '#0F766E';
      };

      const brandIcon = (itemId) => {
        const token = (String(itemId || '').split('_')[1] || '').toLowerCase();
        return KNOWN_ICONS.has(token) ? `./icons/${token}.png` : '';
      };

      const fmtDate = (val) => {
        const s = String(val || '').trim();
        if (!s) return '';
        const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
        return dayjs(s).isValid() ? dayjs(s).format('DD/MM/YYYY') : s;
      };
      const fmtMoney = (v) => '৳' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const fmtSigned = (v) => (Number(v || 0) >= 0 ? '+' : '-') + fmtMoney(Math.abs(Number(v || 0)));

      // Recompute journal rows dynamically from details + capital (guarantees identical math locally & offline)
      const journalRows = computed(() => {
        const asc = db.journal.toSorted((a, b) => a.date.localeCompare(b.date));
        let prevOverall = 0;
        const computedAsc = asc.map((j, idx) => {
          const dayItems = db.details.filter((d) => d.date === j.date);
          const sumCat = (c) => dayItems.filter((d) => d.category === c).reduce((s, d) => s + Number(d.lineTotal || 0), 0);
          const mfsTotal = dayItems.length ? sumCat('MFS') : Number(j.mfsTotal || 0);
          const simTotal = dayItems.length ? sumCat('SIM') : Number(j.simTotal || 0);
          const cardsTotal = dayItems.length ? sumCat('CARD') : Number(j.cardsTotal || 0);
          const cashInHand = Number(j.cashInHand || 0);
          const totalAssets = mfsTotal + simTotal + cardsTotal + cashInHand;

          const totalIn = db.capital.filter((c) => c.date <= j.date && c.direction === 'IN').reduce((s, c) => s + Number(c.amount || 0), 0);
          const totalOut = db.capital.filter((c) => c.date <= j.date && c.direction === 'OUT').reduce((s, c) => s + Number(c.amount || 0), 0);
          const netInvest = totalIn - totalOut;
          const overallProfitLoss = totalAssets - netInvest;
          const dailyProfitLoss = idx === 0 ? overallProfitLoss : overallProfitLoss - prevOverall;
          prevOverall = overallProfitLoss;

          return {
            ...j,
            mfsTotal, simTotal, cardsTotal, cashInHand,
            totalAssets, totalIn, totalOut, netInvest,
            overallProfitLoss, dailyProfitLoss
          };
        });
        return computedAsc.toReversed();
      });

      const isSavedDay = computed(() => db.journal.some((j) => j.date === selectedDate.value));

      const liveMfsTotal = computed(() =>
        activeByCategory('MFS').reduce((sum, it) => sum + (Number(formBalances[it.itemId]) || 0), 0)
      );
      const liveSimTotal = computed(() =>
        activeByCategory('SIM').reduce((sum, it) => sum + (Number(formBalances[it.itemId]) || 0), 0)
      );
      const liveCardsTotal = computed(() =>
        activeByCategory('CARD').reduce((sum, it) => sum + (Number(formCardQty[it.itemId]) || 0) * Number(it.unitPrice || 0), 0)
      );
      const liveTotalAssets = computed(() => liveMfsTotal.value + liveSimTotal.value + liveCardsTotal.value + (Number(formCash.value) || 0));

      const liveNetInvest = computed(() => {
        const upTo = db.capital.filter((c) => c.date <= selectedDate.value);
        const totalIn = upTo.filter((c) => c.direction === 'IN').reduce((s, c) => s + Number(c.amount || 0), 0);
        const totalOut = upTo.filter((c) => c.direction === 'OUT').reduce((s, c) => s + Number(c.amount || 0), 0);
        return totalIn - totalOut;
      });
      const liveOverallPL = computed(() => liveTotalAssets.value - liveNetInvest.value);
      const liveDailyPL = computed(() => {
        const prev = journalRows.value.find((r) => r.date < selectedDate.value);
        return prev ? liveOverallPL.value - prev.overallProfitLoss : liveOverallPL.value;
      });

      const totalCapIn = computed(() => db.capital.filter((c) => c.direction === 'IN').reduce((s, c) => s + Number(c.amount || 0), 0));
      const totalCapOut = computed(() => db.capital.filter((c) => c.direction === 'OUT').reduce((s, c) => s + Number(c.amount || 0), 0));

      const summaryKpis = computed(() => {
        const latest = journalRows.value[0];
        return [
          { label: 'মোট ইনভেস্ট (Total In)', val: fmtMoney(totalCapIn.value), cls: '' },
          { label: 'উত্তোলন ও খরচ (Total Out)', val: fmtMoney(totalCapOut.value), cls: '' },
          { label: 'সর্বশেষ মোট টাকা', val: fmtMoney(latest ? latest.totalAssets : 0), cls: '' },
          { label: 'সর্বশেষ মোট লাভ/ক্ষতি', val: fmtSigned(latest ? latest.overallProfitLoss : 0), cls: (!latest || latest.overallProfitLoss >= 0) ? 'text-profit' : 'text-loss' }
        ];
      });

      const filteredSettings = computed(() => {
        const q = settingsQuery.value.toLowerCase();
        return db.settings.filter((s) =>
          (settingsFilter.value === 'ALL' || s.category === settingsFilter.value) &&
          (!q || s.displayName.toLowerCase().includes(q) || s.itemId.toLowerCase().includes(q) || (s.note || '').toLowerCase().includes(q))
        );
      });
      const countByCat = (cat) => cat === 'ALL' ? db.settings.length : db.settings.filter((s) => s.category === cat).length;

      function loadDateIntoForm(dateStr) {
        Object.keys(formBalances).forEach((k) => delete formBalances[k]);
        Object.keys(formCardQty).forEach((k) => delete formCardQty[k]);
        const dayDetails = db.details.filter((d) => d.date === dateStr);
        for (const it of db.settings) {
          const found = dayDetails.find((d) => d.itemId === it.itemId);
          if (it.category === 'CARD') {
            const q = found ? Number(found.qty) : 0;
            formCardQty[it.itemId] = q > 0 ? q : '';
          } else {
            const v = found ? Number(found.unitRate) : 0;
            formBalances[it.itemId] = v > 0 ? v : '';
          }
        }
        const j = db.journal.find((r) => r.date === dateStr);
        const cash = j ? Number(j.cashInHand || 0) : 0;
        formCash.value = cash > 0 ? cash : '';
        formNotes.value = j ? (j.notes || '') : '';
      }

      watch(selectedDate, (d) => loadDateIntoForm(d));

      function applyServerData(data) {
        db.config = data.config || db.config;
        db.settings = data.settings || [];
        db.capital = data.capital || [];
        db.details = data.details || [];
        db.journal = data.journal || [];
        loadDateIntoForm(selectedDate.value);
      }

      function persistLocal() {
        if (!allowLocalDemo) return;
        localDb.value = clone({ config: db.config, settings: db.settings, capital: db.capital, details: db.details, journal: db.journal });
      }

      async function callBackend(action, payload = {}, pinOverride = null, withMeta = false) {
        const pinToSend = pinOverride !== null ? pinOverride : (verifiedPin.value || appPin.value || '');
        try {
          if (isGasHosted) {
            const fnMap = { bootstrap: 'apiBootstrap', verifyPin: 'apiVerifyPin', saveClosing: 'apiSaveClosing', addCapital: 'apiAddCapital', deleteCapital: 'apiDeleteCapital', saveSettings: 'apiSaveSettings' };
            return await new Promise((resolve, reject) => {
              const runner = google.script.run
                .withSuccessHandler((res) => {
                  if (!res || !res.ok) return reject(new Error(res?.error || 'Apps Script error'));
                  resolve(withMeta ? { data: res.data ?? null, auth: res.auth ?? null } : (res.data ?? res));
                })
                .withFailureHandler(reject);
              runner[fnMap[action]]((action === 'bootstrap' || action === 'verifyPin') ? pinToSend : { ...payload, pin: pinToSend });
            });
          }
          if (effectiveApiUrl.value) {
            const res = await fetch(effectiveApiUrl.value, {
              method: 'POST',
              cache: 'no-store',
              referrerPolicy: 'no-referrer',
              signal: AbortSignal.timeout(15_000),
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({ action, pin: pinToSend, payload })
            });
            const json = await res.json();
            if (!json.ok) throw new Error(json.error || 'Request failed');
            return withMeta ? { data: json.data ?? null, auth: json.auth ?? null } : (json.data ?? json);
          }
          if (!allowLocalDemo) {
            throw new Error('Google Sheet Web App URL is required.');
          }
          return withMeta ? { data: null, auth: null } : null;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'TimeoutError') {
            throw new Error('সার্ভার থেকে উত্তর আসতে দেরি হচ্ছে — আবার চেষ্টা করুন', { cause: err });
          }
          if (String(err.message || err).toLowerCase().includes('invalid pin')) {
            pinVerifiedDate.value = '';
            pinExpiresOn.value = '';
            pinTier.value = '';
            verifiedPin.value = '';
          }
          throw err;
        }
      }

      function applyPinUnlock(code, auth) {
        const isMaster = auth?.pinType === 'master';
        const expires = isMaster ? dayjs().add(1, 'month').format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD');
        pinExpiresOn.value = expires;
        pinTier.value = isMaster ? 'master' : 'daily';
        pinVerifiedDate.value = dayjs().format('YYYY-MM-DD');
        verifiedPin.value = code;
        appPin.value = code;
        return { isMaster, expires };
      }

      async function unlockWithPin() {
        const code = String(pinInput.value || '').trim();
        if (!code) {
          pinError.value = 'পিন লিখুন';
          return;
        }
        pinError.value = '';
        pinChecking.value = true;
        try {
          let auth = { pinType: 'daily', unlockDays: 1 };
          if (isGasHosted || effectiveApiUrl.value || !allowLocalDemo) {
            const res = await callBackend('bootstrap', {}, code, true);
            if (res && res.data) applyServerData(res.data);
            if (res && res.auth) auth = res.auth;
          } else {
            const expectedDaily = String((db.config && db.config.App_PIN) || '1234').trim();
            const expectedMaster = String((db.config && db.config.Master_PIN) || '9999').trim();
            if (expectedMaster && code === expectedMaster) {
              auth = { pinType: 'master', unlockDays: 30 };
            } else if (code === expectedDaily) {
              auth = { pinType: 'daily', unlockDays: 1 };
            } else {
              throw new Error('ভুল পিন — আবার চেষ্টা করুন');
            }
          }
          applyPinUnlock(code, auth);
          pinInput.value = '';
          showPin.value = false;
          showToast('আজকের জন্য আনলক হয়েছে');
        } catch (err) {
          pinError.value = err.message || 'ভুল পিন — আবার চেষ্টা করুন';
        } finally {
          pinChecking.value = false;
        }
      }

      function lockNow() {
        pinVerifiedDate.value = '';
        pinExpiresOn.value = '';
        pinTier.value = '';
        verifiedPin.value = '';
        appPin.value = '';
        pinInput.value = '';
        pinError.value = '';
        if (!allowLocalDemo || effectiveApiUrl.value) {
          applyServerData(clone(EMPTY_DB));
        }
      }

      async function refreshLive() {
        if (!isGasHosted && !effectiveApiUrl.value) return;
        syncing.value = true;
        try {
          const data = await callBackend('bootstrap');
          if (data) applyServerData(data);
          showToast('লাইভ ডাটা আপডেট হয়েছে');
        } catch (err) {
          showToast(err.message || 'Sync failed', 'warning');
        } finally {
          syncing.value = false;
        }
      }

      async function updateAppPin() {
        const pinStr = String(newPin.value || '').trim();
        if (!/^\d{4,8}$/.test(pinStr)) {
          return showDialog({ title: 'Invalid PIN', message: '৪ থেকে ৮ সংখ্যার পিন দিন (যেমন: 4567)' });
        }
        saving.value = true;
        try {
          const remote = await callBackend('saveSettings', { appPin: pinStr });
          if (remote) applyServerData(remote);
          else {
            db.config = { ...(db.config || {}), App_PIN: pinStr };
            persistLocal();
          }
          if (pinTier.value !== 'master') {
            verifiedPin.value = pinStr;
            appPin.value = pinStr;
            pinVerifiedDate.value = dayjs().format('YYYY-MM-DD');
            pinExpiresOn.value = dayjs().format('YYYY-MM-DD');
          }
          newPin.value = '';
          showToast('নতুন পিন সেভ হয়েছে');
        } catch (err) {
          showDialog({ title: 'Error', message: err.message || String(err), danger: true });
        } finally {
          saving.value = false;
        }
      }

      async function saveClosing() {
        saving.value = true;
        try {
          const date = selectedDate.value;
          const items = [
            ...activeByCategory('MFS').map((it) => ({ itemId: it.itemId, category: 'MFS', itemName: it.displayName, qty: 1, unitRate: Number(formBalances[it.itemId]) || 0 })),
            ...activeByCategory('SIM').map((it) => ({ itemId: it.itemId, category: 'SIM', itemName: it.displayName, qty: 1, unitRate: Number(formBalances[it.itemId]) || 0 })),
            ...activeByCategory('CARD').map((it) => ({ itemId: it.itemId, category: 'CARD', itemName: it.displayName, qty: Number(formCardQty[it.itemId]) || 0, unitRate: Number(it.unitPrice) || 0 }))
          ];
          const payload = { date, cashInHand: Number(formCash.value) || 0, notes: formNotes.value, items };

          const remote = await callBackend('saveClosing', payload);
          if (remote) applyServerData(remote);
          else {
            for (const it of items) {
              const entryId = `${date}_${it.itemId}`;
              const row = { entryId, date, ...it, lineTotal: it.qty * it.unitRate };
              const idx = db.details.findIndex((d) => d.entryId === entryId);
              if (idx >= 0) db.details[idx] = row;
              else db.details.push(row);
            }
            const jIdx = db.journal.findIndex((r) => r.date === date);
            const jRow = { date, cashInHand: payload.cashInHand, notes: payload.notes, updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss') };
            if (jIdx >= 0) db.journal[jIdx] = jRow;
            else db.journal.unshift(jRow);
            persistLocal();
          }
          showToast(`${fmtDate(date)} হিসাব সেভ হয়েছে`);
        } catch (err) {
          showDialog({ title: 'Error', message: err.message || String(err), danger: true });
        } finally {
          saving.value = false;
        }
      }

      async function addCapital() {
        if (!capForm.amount || capForm.amount <= 0) return;
        saving.value = true;
        try {
          const remote = await callBackend('addCapital', { ...capForm });
          if (remote) applyServerData(remote);
          else {
            const nextNum = db.capital.reduce((m, c) => Math.max(m, parseInt((c.txnId.match(/\d+/) || [0])[0], 10)), 0) + 1;
            db.capital.unshift({
              txnId: 'CAP-' + String(nextNum).padStart(3, '0'),
              date: capForm.date, direction: capForm.direction, amount: Number(capForm.amount),
              type: capForm.type, channel: capForm.channel, note: capForm.note,
              createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss')
            });
            persistLocal();
          }
          capForm.amount = null;
          capForm.note = '';
          showToast('লেনদেন যোগ হয়েছে');
        } catch (err) {
          showDialog({ title: 'Error', message: err.message || String(err), danger: true });
        } finally {
          saving.value = false;
        }
      }

      async function deleteCapital(txnId) {
        const confirmed = await showDialog({
          title: `${txnId} মুছবেন?`,
          message: 'এই লেনদেনটি স্থায়ীভাবে মুছে ফেলা হবে।',
          confirmText: 'হ্যাঁ, মুছুন',
          cancelText: 'বাতিল',
          danger: true
        });
        if (!confirmed) return;
        saving.value = true;
        try {
          const remote = await callBackend('deleteCapital', { txnId });
          if (remote) applyServerData(remote);
          else {
            db.capital = db.capital.filter((c) => c.txnId !== txnId);
            persistLocal();
          }
          showToast('মুছে ফেলা হয়েছে');
        } catch (err) {
          showDialog({ title: 'Error', message: err.message || String(err), danger: true });
        } finally {
          saving.value = false;
        }
      }

      async function saveSettings() {
        saving.value = true;
        try {
          const remote = await callBackend('saveSettings', { items: db.settings });
          if (remote) applyServerData(remote);
          else persistLocal();
          showToast('সেটিংস সেভ হয়েছে');
        } catch (err) {
          showDialog({ title: 'Error', message: err.message || String(err), danger: true });
        } finally {
          saving.value = false;
        }
      }

      function addSettingItem() {
        if (!newItem.displayName || !newItem.unitPrice) return;
        const slug = newItem.displayName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase() || Date.now();
        db.settings.push({
          itemId: `${newItem.category}_${slug}`.slice(0, 28),
          category: newItem.category,
          displayName: newItem.displayName,
          unitPrice: Number(newItem.unitPrice),
          active: true,
          sortOrder: db.settings.length + 1,
          note: newItem.note
        });
        newItem.displayName = ''; newItem.unitPrice = null; newItem.note = '';
        saveSettings();
      }

      function copyPreviousDay() {
        const prev = journalRows.value.find((r) => r.date < selectedDate.value);
        if (!prev) return showToast('আগের কোনো দিনের হিসাব নেই', 'info');
        loadDateIntoForm(prev.date);
        showToast(`${fmtDate(prev.date)} থেকে ব্যালেন্স কপি হয়েছে`);
      }

      async function copyWhatsAppSummary() {
        const lines = [
          `*${shopName.value}* — ${fmtDate(selectedDate.value)}`,
          `MFS: ${fmtMoney(liveMfsTotal.value)}`,
          `SIM: ${fmtMoney(liveSimTotal.value)}`,
          `Cards: ${fmtMoney(liveCardsTotal.value)}`,
          `Cash: ${fmtMoney(formCash.value)}`,
          `*Total Assets:* ${fmtMoney(liveTotalAssets.value)}`,
          `Net Invest: ${fmtMoney(liveNetInvest.value)}`,
          `Overall P/L: ${fmtSigned(liveOverallPL.value)}`,
          `Day P/L: ${fmtSigned(liveDailyPL.value)}`
        ].join('\n');
        await copy(lines);
        showToast('Summary copied!');
      }

      async function connectSheet() {
        saving.value = true;
        try {
          apiUrl.value = draftApiUrl.value;
          const pinToTry = String(draftPin.value || verifiedPin.value || '').trim();
          if (pinToTry) {
            const res = await callBackend('bootstrap', {}, pinToTry, true);
            if (res && res.data) applyServerData(res.data);
            applyPinUnlock(pinToTry, res?.auth);
            showToast('Google Sheet synced!');
          } else {
            lockNow();
            showToast('Sheet connected — unlock with PIN', 'info');
          }
          closeConnectModal();
        } catch (err) {
          showDialog({ title: 'Sync Failed', message: err.message || String(err), danger: true });
        } finally {
          saving.value = false;
        }
      }

      async function installPwa() {
        installPromptSeen.value = true;
        closeInstallModal();
        const promptEvt = deferredInstallPrompt.value;
        if (!promptEvt) return;
        promptEvt.prompt();
        const choice = await promptEvt.userChoice.catch(() => ({ outcome: 'dismissed' }));
        deferredInstallPrompt.value = null;
        if (choice && choice.outcome === 'accepted') {
          showToast('অ্যাপ ইনস্টল হচ্ছে...');
        }
      }

      function useLocalMode() {
        if (!allowLocalDemo) return;
        apiUrl.value = '';
        draftApiUrl.value = DEFAULT_API_URL;
        applyServerData(clone(localDb.value));
        closeConnectModal();
        showToast('Switched to Local Demo mode', 'info');
      }

      function resetLocalDemo() {
        if (!allowLocalDemo) return;
        localDb.value = clone(SEED_DB);
        apiUrl.value = '';
        draftApiUrl.value = DEFAULT_API_URL;
        applyServerData(clone(SEED_DB));
        closeConnectModal();
        showToast('Demo data reset!');
      }

      function useDefaultSheet() {
        apiUrl.value = DEFAULT_API_URL;
        draftApiUrl.value = DEFAULT_API_URL;
        connectSheet();
      }

      const openDatePicker = (e) => { e?.target?.showPicker?.(); };

      function onTabKeydown(e, idx) {
        let next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        e.preventDefault();
        activeTab.value = tabs[next].id;
        nextTick(() => document.getElementById(`tab-${tabs[next].id}`)?.focus());
      }

      const shiftDate = (days) => { selectedDate.value = dayjs(selectedDate.value).add(days, 'day').format('YYYY-MM-DD'); };
      const shiftCapDate = (days) => { capForm.date = dayjs(capForm.date).add(days, 'day').format('YYYY-MM-DD'); };
      const stepCard = (id, delta) => {
        const next = Math.max(0, (Number(formCardQty[id]) || 0) + delta);
        formCardQty[id] = next > 0 ? next : '';
      };
      const openDate = (date) => { selectedDate.value = date; activeTab.value = 'daily'; };
      const isTodayDate = (iso) => iso === dayjs().format('YYYY-MM-DD');

      onMounted(async () => {
        applyTheme();
        darkMql.addEventListener('change', (e) => {
          systemTheme.value = e.matches ? 'dark' : 'light';
          applyTheme();
        });
        window.addEventListener('storage', (e) => {
          if (e.key === 'color-scheme') {
            themePref.value = (e.newValue === 'light' || e.newValue === 'dark') ? e.newValue : 'system';
            applyTheme();
          }
        });
        document.addEventListener('wheel', () => {
          const el = document.activeElement;
          if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur();
        }, { passive: true });
        window.addEventListener('beforeinstallprompt', (e) => {
          e.preventDefault();
          deferredInstallPrompt.value = e;
          if (!installPromptSeen.value && !isStandalone.value && !isGasHosted) {
            clearTimeout(installPopupTimer);
            installPopupTimer = setTimeout(showInstallPopupOnce, 400);
          }
        });
        window.addEventListener('appinstalled', () => {
          clearTimeout(installPopupTimer);
          installPromptSeen.value = true;
          closeInstallModal();
          deferredInstallPrompt.value = null;
          isStandalone.value = true;
          showToast('অ্যাপ ইনস্টল হয়েছে!');
        });
        if ('serviceWorker' in navigator && !isGasHosted) {
          navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
        }
        if (!installPromptSeen.value && !isStandalone.value && !isGasHosted) {
          installPopupTimer = setTimeout(showInstallPopupOnce, 1200);
        }
        if (!('closedBy' in HTMLDialogElement.prototype)) {
          const outside = (e, d) => {
            const r = d.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          };
          for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
            let pressedOutside = false;
            d.addEventListener('pointerdown', (e) => { pressedOutside = d.open && outside(e, d); });
            d.addEventListener('pointerup', (e) => { if (pressedOutside && d.open && outside(e, d)) d.close(); });
          }
        }
        if (allowLocalDemo && !effectiveApiUrl.value && db.config) {
          if (!db.config.App_PIN) db.config.App_PIN = '1234';
          if (!db.config.Master_PIN) db.config.Master_PIN = '9999';
        }
        loadDateIntoForm(selectedDate.value);
        if (isUnlocked.value && (isGasHosted || effectiveApiUrl.value)) {
          loadingLive.value = true;
          try {
            const data = await callBackend('bootstrap');
            if (data) applyServerData(data);
          } catch (err) {
            showToast(err.message || 'Offline / sync failed', 'warning');
          } finally {
            loadingLive.value = false;
          }
        }
      });

      return {
        APP_VERSION, APP_RELEASE_DATE,
        isOnline, db, saving, loadingLive, syncing, activeTab, tabs, selectedDate, formBalances, formCardQty, formCash, formNotes,
        capForm, capitalTypes, capitalChannels, settingsFilter, settingsQuery, newItem, draftApiUrl, draftPin,
        pinInput, pinError, pinChecking, showPin, newPin, isUnlocked, allowLocalDemo,
        canInstallPwa, isStandalone, isIos, installPwa, installDialog, closeInstallModal,
        themePref, systemTheme, resolvedTheme, setTheme, toggleTheme,
        mobileTableView, toggleMobileTableView,
        connectDialog, confirmDialog, toastEl, toastState, toastIcon, confirmState,
        shopName, modeLabel, activeByCategory, brandColor, brandIcon, fmtDate, fmtMoney, fmtSigned, journalRows, isSavedDay,
        liveMfsTotal, liveSimTotal, liveCardsTotal, liveTotalAssets, liveNetInvest, liveOverallPL, liveDailyPL,
        totalCapIn, totalCapOut, summaryKpis, filteredSettings, countByCat,
        unlockWithPin, lockNow, refreshLive, updateAppPin, openConnectModal, closeConnectModal, openDatePicker, onTabKeydown,
        saveClosing, addCapital, deleteCapital, saveSettings, addSettingItem, copyPreviousDay,
        copyWhatsAppSummary, connectSheet, useLocalMode, resetLocalDemo, useDefaultSheet, shiftDate, shiftCapDate, stepCard, openDate, isTodayDate
      };
    }
  }).mount('#app');
})();
