export function safeReadStr(key, fallback = '') {
  try {
    const val = localStorage.getItem(key)
    return val === null ? fallback : val
  } catch {
    return fallback
  }
}

export function safeWriteStr(key, val) {
  try {
    if (val === '' || val === null || val === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, String(val))
  } catch {}
}

export function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

export function safeRemove(key) {
  try {
    localStorage.removeItem(key)
  } catch {}
}
