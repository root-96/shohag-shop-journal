import { fmtDate } from './date.js'
import { fmtMoney, fmtSigned } from './format.js'

export function nonNeg(v) {
  return Math.max(0, Number(v) || 0)
}

export function detailLineTotal(d) {
  const lt = Number(d?.lineTotal)
  return lt > 0 ? lt : nonNeg(d?.qty) * nonNeg(d?.unitRate)
}

export function getSavedNonZeroIdsForDate(details, dateStr) {
  return new Set(
    (details || [])
      .filter(
        (d) =>
          d.date === dateStr &&
          (Number(d.lineTotal) > 0 || Number(d.qty) * Number(d.unitRate) > 0)
      )
      .map((d) => d.itemId)
  )
}

export function getVisibleItemsByCategory({
  settings,
  cat,
  savedNonZeroIds,
  formBalances,
  formCardQty
}) {
  return (settings || [])
    .filter(
      (s) =>
        s.category === cat &&
        (s.active ||
          savedNonZeroIds?.has(s.itemId) ||
          (cat === 'CARD' ? Number(formCardQty?.[s.itemId]) > 0 : Number(formBalances?.[s.itemId]) > 0))
    )
    .toSorted((a, b) => a.sortOrder - b.sortOrder)
}

export function sumCapital(capital, maxDate = '') {
  let totalIn = 0
  let totalOut = 0
  for (const c of capital || []) {
    if (maxDate && c.date > maxDate) continue
    const amount = Number(c.amount || 0)
    if (c.direction === 'IN') totalIn += amount
    else if (c.direction === 'OUT') totalOut += amount
  }
  return { totalIn, totalOut, netInvest: totalIn - totalOut }
}

export function sortCapitalRows(rows) {
  return (rows || []).toSorted((a, b) =>
    a.date === b.date
      ? String(b.txnId || '').localeCompare(String(a.txnId || ''))
      : String(b.date || '').localeCompare(String(a.date || ''))
  )
}

export function makeUniqueItemId(category, displayName, existingIds = []) {
  const taken = new Set(existingIds)
  const slug =
    String(displayName || '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .toUpperCase() || String(Date.now())
  const base = `${category}_${slug}`.slice(0, 28)
  if (!taken.has(base)) return base
  let n = 2
  while (n < 1000) {
    const suffix = `_${n}`
    const candidate = `${base.slice(0, 28 - suffix.length)}${suffix}`
    if (!taken.has(candidate)) return candidate
    n += 1
  }
  return `${category}_${Date.now()}`.slice(0, 28)
}

/**
 * Recompute journal rows dynamically from details + capital (guarantees identical math locally & offline).
 */
export function computeJournalRows(journal, details, capital) {
  const asc = (journal || []).toSorted((a, b) => a.date.localeCompare(b.date))
  let prevOverall = 0
  const computedAsc = asc.map((j, idx) => {
    const dayItems = (details || []).filter((d) => d.date === j.date)
    const sumCat = (c) =>
      dayItems
        .filter((d) => d.category === c)
        .reduce((s, d) => s + detailLineTotal(d), 0)
    const mfsTotal = dayItems.length ? sumCat('MFS') : Number(j.mfsTotal || 0)
    const simTotal = dayItems.length ? sumCat('SIM') : Number(j.simTotal || 0)
    const cardsTotal = dayItems.length ? sumCat('CARD') : Number(j.cardsTotal || 0)
    const cashInHand = Number(j.cashInHand || 0)
    const totalAssets = mfsTotal + simTotal + cardsTotal + cashInHand

    const { totalIn, totalOut, netInvest } = sumCapital(capital, j.date)
    const overallProfitLoss = totalAssets - netInvest
    const dailyProfitLoss = idx === 0 ? overallProfitLoss : overallProfitLoss - prevOverall
    prevOverall = overallProfitLoss

    return {
      ...j,
      mfsTotal,
      simTotal,
      cardsTotal,
      cashInHand,
      totalAssets,
      totalIn,
      totalOut,
      netInvest,
      overallProfitLoss,
      dailyProfitLoss
    }
  })
  return computedAsc.toReversed()
}

export function computeSummaryKpis(capital, journalRows) {
  const { totalIn: totalCapIn, totalOut: totalCapOut } = sumCapital(capital)
  const latest = (journalRows || [])[0]
  return [
    { label: 'মোট ইনভেস্ট (Total In)', val: fmtMoney(totalCapIn), cls: '' },
    { label: 'উত্তোলন ও খরচ (Total Out)', val: fmtMoney(totalCapOut), cls: '' },
    { label: 'সর্বশেষ মোট টাকা', val: fmtMoney(latest ? latest.totalAssets : 0), cls: '' },
    {
      label: 'সর্বশেষ মোট লাভ/ক্ষতি',
      val: fmtSigned(latest ? latest.overallProfitLoss : 0),
      cls: !latest || latest.overallProfitLoss >= 0 ? 'text-profit' : 'text-loss'
    }
  ]
}

export function buildClosingPayload({
  date,
  mfsItems,
  simItems,
  cardItems,
  formBalances,
  formCardQty,
  formCardRates = {},
  formCash,
  formNotes
}) {
  const items = [
    ...mfsItems.map((it) => ({
      itemId: it.itemId,
      category: 'MFS',
      itemName: it.displayName,
      qty: 1,
      unitRate: nonNeg(formBalances[it.itemId])
    })),
    ...simItems.map((it) => ({
      itemId: it.itemId,
      category: 'SIM',
      itemName: it.displayName,
      qty: 1,
      unitRate: nonNeg(formBalances[it.itemId])
    })),
    ...cardItems.map((it) => ({
      itemId: it.itemId,
      category: 'CARD',
      itemName: it.displayName,
      qty: nonNeg(formCardQty[it.itemId]),
      unitRate:
        formCardRates[it.itemId] !== undefined
          ? nonNeg(formCardRates[it.itemId])
          : nonNeg(it.unitPrice)
    }))
  ]
  return {
    date,
    cashInHand: nonNeg(formCash),
    notes: formNotes || '',
    items
  }
}

export function buildWhatsAppSummary({
  shopName,
  date,
  mfsTotal,
  simTotal,
  cardsTotal,
  cashInHand,
  totalAssets,
  netInvest,
  overallPL,
  dailyPL
}) {
  return [
    `*${shopName}* — ${fmtDate(date)}`,
    `MFS: ${fmtMoney(mfsTotal)}`,
    `SIM: ${fmtMoney(simTotal)}`,
    `Cards: ${fmtMoney(cardsTotal)}`,
    `Cash: ${fmtMoney(cashInHand)}`,
    `*Total Assets:* ${fmtMoney(totalAssets)}`,
    `Net Invest: ${fmtMoney(netInvest)}`,
    `Overall P/L: ${fmtSigned(overallPL)}`,
    `Day P/L: ${fmtSigned(dailyPL)}`
  ].join('\n')
}
