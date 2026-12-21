export async function copyTextToClipboard(text) {
  const value = String(text ?? '')
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = value
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  }
}

export function openDatePicker(e) {
  e?.target?.showPicker?.()
}

export function setupDialogLightDismissFallback() {
  if (typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) return
  const outside = (e, d) => {
    const r = d.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false
    d.addEventListener('pointerdown', (e) => {
      pressedOutside = d.open && outside(e, d)
    })
    d.addEventListener('pointerup', (e) => {
      if (pressedOutside && d.open && outside(e, d)) d.close()
    })
  }
}

export function isRunningStandalone() {
  if (typeof window === 'undefined') return false
  return Boolean(
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator?.standalone === true
  )
}
