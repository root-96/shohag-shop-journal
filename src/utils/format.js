import { BRAND_COLORS, DEFAULT_CURRENCY, KNOWN_ICONS } from './constants.js'

// Unwraps Vue reactive Proxy wrappers safely (structuredClone throws DataCloneError on Proxies)
export function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

export function fmtMoney(v) {
  return DEFAULT_CURRENCY + Number(v || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

export function fmtSigned(v) {
  const n = Number(v || 0)
  return (n >= 0 ? '+' : '-') + fmtMoney(Math.abs(n))
}

export function isZeroValue(v) {
  if (v === '' || v === null || v === undefined) return false
  if (typeof v === 'number') return v === 0
  const cleaned = String(v).replace(/[,\s৳]/g, '').trim()
  if (!cleaned) return false
  const n = Number(cleaned)
  return Number.isFinite(n) && n === 0
}

export function brandColor(itemId) {
  const id = String(itemId || '')
  const key = Object.keys(BRAND_COLORS).find((k) => id.includes(k))
  return key ? BRAND_COLORS[key] : '#0F766E'
}

export function brandIcon(itemId) {
  const token = (String(itemId || '').split('_')[1] || '').toLowerCase()
  return KNOWN_ICONS.has(token) ? `./icons/${token}.png` : ''
}
