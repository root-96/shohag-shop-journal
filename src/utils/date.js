function pad2(n) {
  return String(n).padStart(2, '0')
}

export function formatLocalIso(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function todayIso(now = new Date()) {
  return formatLocalIso(now)
}

export function nowDateTime(now = new Date()) {
  return `${formatLocalIso(now)} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`
}

export function parseIsoParts(iso) {
  const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) }
}

/**
 * Deterministic DD/MM/YYYY formatting without locale/timezone day-month swapping.
 */
export function fmtDate(val) {
  const s = String(val || '').trim()
  if (!s) return ''
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s
  const d = new Date(s)
  if (!Number.isNaN(d.getTime())) {
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`
  }
  return s
}

export function shiftIsoDate(iso, days) {
  const parts = parseIsoParts(iso)
  const d = parts ? new Date(parts.y, parts.m - 1, parts.d) : new Date()
  d.setDate(d.getDate() + Number(days || 0))
  return formatLocalIso(d)
}

export function addMonthsIso(iso, months = 1) {
  const parts = parseIsoParts(iso)
  const d = parts ? new Date(parts.y, parts.m - 1, parts.d) : new Date()
  const origDay = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + Number(months || 0))
  const lastDayOfTarget = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(origDay, lastDayOfTarget))
  return formatLocalIso(d)
}

export function isTodayDate(iso, today = todayIso()) {
  return Boolean(iso) && String(iso).slice(0, 10) === today
}
