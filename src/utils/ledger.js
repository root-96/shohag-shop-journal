import { fmtDate } from './date.js'
import { fmtMoney, fmtSigned } from './format.js'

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
        .reduce((s, d) => s + Number(d.lineTotal || 0), 0)
    const mfsTotal = dayItems.length ? sumCat('MFS') : Number(j.mfsTotal || 0)
    const simTotal = dayItems.length ? sumCat('SIM') : Number(j.simTotal || 0)
    const cardsTotal = dayItems.length ? sumCat('CARD') : Number(j.cardsTotal || 0)
    const cashInHand = Number(j.cashInHand || 0)
    const totalAssets = mfsTotal + simTotal + cardsTotal + cashInHand

    const totalIn = (capital || [])
      .filter((c) => c.date <= j.date && c.direction === 'IN')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const totalOut = (capital || [])
      .filter((c) => c.date <= j.date && c.direction === 'OUT')
      .reduce((s, c) => s + Number(c.amount || 0), 0)
    const netInvest = totalIn - totalOut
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
  const totalCapIn = (capital || [])
    .filter((c) => c.direction === 'IN')
    .reduce((s, c) => s + Number(c.amount || 0), 0)
  const totalCapOut = (capital || [])
    .filter((c) => c.direction === 'OUT')
    .reduce((s, c) => s + Number(c.amount || 0), 0)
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
  formCash,
  formNotes
}) {
  const items = [
    ...mfsItems.map((it) => ({
      itemId: it.itemId,
      category: 'MFS',
      itemName: it.displayName,
      qty: 1,
      unitRate: Number(formBalances[it.itemId]) || 0
    })),
    ...simItems.map((it) => ({
      itemId: it.itemId,
      category: 'SIM',
      itemName: it.displayName,
      qty: 1,
      unitRate: Number(formBalances[it.itemId]) || 0
    })),
    ...cardItems.map((it) => ({
      itemId: it.itemId,
      category: 'CARD',
      itemName: it.displayName,
      qty: Number(formCardQty[it.itemId]) || 0,
      unitRate: Number(it.unitPrice) || 0
    }))
  ]
  return {
    date,
    cashInHand: Number(formCash) || 0,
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
