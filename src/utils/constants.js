export const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycbwoUHCj43tnos5YlHTy5dVlaLvXkGvayd3wo-dvzNHE8e7BdANQFlkW6Hfe8mxYj6E42A/exec'

export const APP_VERSION = 'v2.1.3'
export const APP_RELEASE_DATE = '31/12/2026'
export const LOCAL_DEMO_DELAY_MS = 650
export const DEFAULT_SHOP_NAME = 'বিসমিল্লাহ টেলিকম'
export const DEFAULT_CURRENCY = '৳'
export const DEFAULT_TIMEZONE = 'Asia/Dhaka'

export const IS_LOCALHOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '::1', ''].includes(window.location.hostname)

export const STORAGE_KEYS = {
  API_URL: 'ssj_api_url_v2',
  APP_PIN: 'ssj_app_pin',
  PIN_VERIFIED_DATE: 'ssj_pin_verified_date',
  PIN_EXPIRES_ON: 'ssj_pin_expires_on',
  PIN_DAYS: 'ssj_pin_days',
  VERIFIED_PIN: 'ssj_verified_pin',
  LEGACY_PIN_TIER: 'ssj_pin_tier',
  LOCAL_DB: 'ssj_local_db_v1',
  INSTALL_PROMPT_SEEN: 'ssj_install_prompt_seen_v1',
  MOBILE_TABLE_VIEW: 'ssj_mobile_table_view',
  THEME: 'color-scheme'
}

export const EMPTY_DB = {
  config: {
    Shop_Name: DEFAULT_SHOP_NAME,
    Currency: DEFAULT_CURRENCY,
    Timezone: DEFAULT_TIMEZONE
  },
  settings: [],
  capital: [],
  details: [],
  journal: []
}

export const TABS = [
  { id: 'daily', label: 'দৈনিক হিসাব', icon: 'fa-solid fa-pen-to-square' },
  { id: 'capital', label: 'ইনভেস্ট / খরচ', icon: 'fa-solid fa-coins' },
  { id: 'history', label: 'রিপোর্ট', icon: 'fa-solid fa-chart-line' },
  { id: 'settings', label: 'সেটিংস', icon: 'fa-solid fa-sliders' }
]

export const CAPITAL_TYPES = ['Initial Invest', 'Added Invest', 'Owner Withdraw', 'Shop Expense']

export const CAPITAL_CHANNELS = [
  'Cash',
  'bKash',
  'Nagad',
  'Rocket',
  'upay',
  'mCash',
  'tap',
  'Bank',
  'Other MFS'
]

export const BRAND_COLORS = {
  BKASH: '#E2136E',
  NAGAD: '#F26522',
  ROCKET: '#8C3494',
  UPAY: '#0072BC',
  GP: '#0078CF',
  SKITTO: '#0284C7',
  ROBI: '#E11D48',
  AIRTEL: '#DC2626',
  BL: '#F59E0B',
  TELETALK: '#16A34A'
}

export const KNOWN_ICONS = new Set([
  'bkash',
  'nagad',
  'rocket',
  'upay',
  'mcash',
  'tap',
  'mycash',
  'firstcash',
  'okwallet',
  'telecash',
  'rupalicash',
  'islamicwallet',
  'meghnapay',
  'gp',
  'robi',
  'airtel',
  'bl',
  'teletalk',
  'skitto'
])
