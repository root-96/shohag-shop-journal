import { describe, expect, it } from 'vitest'
import { addMonthsIso, fmtDate, isTodayDate, shiftIsoDate } from '../src/utils/date.js'
import { brandColor, brandIcon, fmtMoney, fmtSigned, isZeroValue } from '../src/utils/format.js'
import {
  buildClosingPayload,
  buildWhatsAppSummary,
  computeJournalRows,
  computeSummaryKpis,
  getSavedNonZeroIdsForDate,
  getVisibleItemsByCategory,
  makeUniqueItemId,
  sortCapitalRows,
  sumCapital
} from '../src/utils/ledger.js'
import { SEED_DB } from '../src/utils/demo.js'

describe('date utils', () => {
  it('formats ISO strings strictly as DD/MM/YYYY without swapping day/month', () => {
    expect(fmtDate('2026-12-21')).toBe('21/12/2026')
    expect(fmtDate('2026-12-06')).toBe('06/12/2026')
    expect(fmtDate('2026-12-06T00:00:00.000Z')).toBe('06/12/2026')
    expect(fmtDate('06/12/2026')).toBe('06/12/2026')
    expect(fmtDate('')).toBe('')
  })

  it('shifts ISO dates and adds months safely across month boundaries', () => {
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftIsoDate('2026-12-01', -1)).toBe('2026-11-30')
    expect(addMonthsIso('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonthsIso('2026-12-10', 1)).toBe('2027-01-10')
  })

  it('checks isTodayDate accurately', () => {
    expect(isTodayDate('2026-12-21', '2026-12-21')).toBe(true)
    expect(isTodayDate('2026-12-20', '2026-12-21')).toBe(false)
    expect(isTodayDate('', '2026-12-21')).toBe(false)
  })
})

describe('format utils', () => {
  it('formats Taka amounts and signed profit/loss', () => {
    expect(fmtMoney(1234.5)).toBe('৳1,234.50')
    expect(fmtMoney(0)).toBe('৳0.00')
    expect(fmtSigned(500)).toBe('+৳500.00')
    expect(fmtSigned(-250)).toBe('-৳250.00')
  })

  it('resolves known brand icons and fallback colors', () => {
    expect(brandIcon('MFS_BKASH')).toBe('./icons/bkash.png')
    expect(brandIcon('CARD_AIRTEL_19')).toBe('./icons/airtel.png')
    expect(brandIcon('MFS_UNKNOWN_WALLET')).toBe('')
    expect(brandColor('MFS_BKASH')).toBe('#E2136E')
    expect(brandColor('CUSTOM_ITEM')).toBe('#0F766E')
  })

  it('detects numeric zero values without flagging empty strings or non-zero numbers', () => {
    expect(isZeroValue(0)).toBe(true)
    expect(isZeroValue('0')).toBe(true)
    expect(isZeroValue('0.00')).toBe(true)
    expect(isZeroValue('৳ 0')).toBe(true)
    expect(isZeroValue('')).toBe(false)
    expect(isZeroValue('   ')).toBe(false)
    expect(isZeroValue(null)).toBe(false)
    expect(isZeroValue(undefined)).toBe(false)
    expect(isZeroValue(10)).toBe(false)
    expect(isZeroValue('12.5')).toBe(false)
    expect(isZeroValue('abc')).toBe(false)
  })
})

describe('ledger math & historical inactive items', () => {
  it('computes journal rows and P/L accurately from SEED_DB', () => {
    const rows = computeJournalRows(SEED_DB.journal, SEED_DB.details, SEED_DB.capital)
    expect(rows).toHaveLength(2)
    // Latest first: 2026-12-06
    expect(rows[0].date).toBe('2026-12-06')
    expect(rows[0].mfsTotal).toBe(77500)
    expect(rows[0].simTotal).toBe(21200)
    expect(rows[0].cardsTotal).toBe(861)
    expect(rows[0].cashInHand).toBe(21859)
    expect(rows[0].totalAssets).toBe(121420)
    expect(rows[0].netInvest).toBe(119500)
    expect(rows[0].overallProfitLoss).toBe(1920)
    // Day 1: 2026-12-05
    expect(rows[1].date).toBe('2026-12-05')
    expect(rows[1].totalAssets).toBe(100850)
    expect(rows[1].netInvest).toBe(100000)
    expect(rows[1].overallProfitLoss).toBe(850)
    expect(rows[0].dailyProfitLoss).toBe(1070)
  })

  it('computes summary KPIs cleanly', () => {
    const rows = computeJournalRows(SEED_DB.journal, SEED_DB.details, SEED_DB.capital)
    const kpis = computeSummaryKpis(SEED_DB.capital, rows)
    expect(kpis).toHaveLength(4)
    expect(kpis[0].val).toBe('৳120,000.00')
    expect(kpis[1].val).toBe('৳500.00')
    expect(kpis[2].val).toBe('৳121,420.00')
    expect(kpis[3].val).toBe('+৳1,920.00')
    expect(kpis[3].cls).toBe('text-profit')
  })

  it('keeps deactivated items visible on historical dates when non-zero', () => {
    const deactivatedSettings = SEED_DB.settings.map((s) =>
      s.itemId === 'MFS_BKASH' ? { ...s, active: false } : s
    )
    const savedIds = getSavedNonZeroIdsForDate(SEED_DB.details, '2026-12-06')
    const visible = getVisibleItemsByCategory({
      settings: deactivatedSettings,
      cat: 'MFS',
      savedNonZeroIds: savedIds,
      formBalances: {},
      formCardQty: {}
    })
    expect(visible.some((it) => it.itemId === 'MFS_BKASH')).toBe(true)

    const emptyDayIds = getSavedNonZeroIdsForDate(SEED_DB.details, '2026-12-21')
    const visibleToday = getVisibleItemsByCategory({
      settings: deactivatedSettings,
      cat: 'MFS',
      savedNonZeroIds: emptyDayIds,
      formBalances: {},
      formCardQty: {}
    })
    expect(visibleToday.some((it) => it.itemId === 'MFS_BKASH')).toBe(false)
  })

  it('converts blank string inputs to 0 in closing payload', () => {
    const payload = buildClosingPayload({
      date: '2026-12-21',
      mfsItems: [{ itemId: 'MFS_BKASH', displayName: 'বিকাশ (bKash)' }],
      simItems: [{ itemId: 'SIM_GP', displayName: 'GP' }],
      cardItems: [{ itemId: 'CARD_GP_29', displayName: 'GP 29', unitPrice: 29 }],
      formBalances: { MFS_BKASH: '', SIM_GP: 500 },
      formCardQty: { CARD_GP_29: '' },
      formCash: '',
      formNotes: 'test'
    })
    expect(payload.cashInHand).toBe(0)
    expect(payload.items[0].unitRate).toBe(0)
    expect(payload.items[1].unitRate).toBe(500)
    expect(payload.items[2].qty).toBe(0)
  })

  it('clamps negative numbers to 0 in closing payload', () => {
    const payload = buildClosingPayload({
      date: '2026-12-24',
      mfsItems: [{ itemId: 'MFS_BKASH', displayName: 'বিকাশ (bKash)' }],
      simItems: [{ itemId: 'SIM_GP', displayName: 'GP' }],
      cardItems: [{ itemId: 'CARD_GP_29', displayName: 'GP 29', unitPrice: -29 }],
      formBalances: { MFS_BKASH: -50, SIM_GP: 500 },
      formCardQty: { CARD_GP_29: -2 },
      formCash: -100,
      formNotes: 'clamp'
    })
    expect(payload.cashInHand).toBe(0)
    expect(payload.items[0].unitRate).toBe(0)
    expect(payload.items[1].unitRate).toBe(500)
    expect(payload.items[2].qty).toBe(0)
    expect(payload.items[2].unitRate).toBe(0)
  })

  it('falls back to qty * unitRate when detail lineTotal is 0 or blank', () => {
    const rows = computeJournalRows(
      [{ date: '2026-12-29', cashInHand: 1000 }],
      [
        { date: '2026-12-29', category: 'MFS', itemId: 'MFS_BKASH', qty: 1, unitRate: 5000, lineTotal: 5000 },
        { date: '2026-12-29', category: 'CARD', itemId: 'CARD_GP_29', qty: 10, unitRate: 29, lineTotal: 0 },
        { date: '2026-12-29', category: 'CARD', itemId: 'CARD_GP_39', qty: 2, unitRate: 39, lineTotal: '' }
      ],
      []
    )
    expect(rows[0].mfsTotal).toBe(5000)
    expect(rows[0].cardsTotal).toBe(368)
    expect(rows[0].totalAssets).toBe(6368)
  })

  it('honors formCardRates in buildClosingPayload and falls back to Settings unitPrice', () => {
    const payload = buildClosingPayload({
      date: '2026-12-29',
      mfsItems: [],
      simItems: [],
      cardItems: [
        { itemId: 'CARD_GP_29', displayName: 'GP 29', unitPrice: 35 },
        { itemId: 'CARD_GP_39', displayName: 'GP 39', unitPrice: 45 }
      ],
      formBalances: {},
      formCardQty: { CARD_GP_29: 10, CARD_GP_39: 2 },
      formCardRates: { CARD_GP_29: 29 },
      formCash: 0,
      formNotes: ''
    })
    expect(payload.items[0].unitRate).toBe(29)
    expect(payload.items[1].unitRate).toBe(45)
  })

  it('formats WhatsApp summary with DD/MM/YYYY date', () => {
    const text = buildWhatsAppSummary({
      shopName: 'বিসমিল্লাহ টেলিকম',
      date: '2026-12-21',
      mfsTotal: 1000,
      simTotal: 500,
      cardsTotal: 200,
      cashInHand: 300,
      totalAssets: 2000,
      netInvest: 1500,
      overallPL: 500,
      dailyPL: 100
    })
    expect(text).toContain('*বিসমিল্লাহ টেলিকম* — 21/12/2026')
    expect(text).toContain('*Total Assets:* ৳2,000.00')
    expect(text).toContain('Overall P/L: +৳500.00')
  })

  it('sums capital totals, sorts rows descending, and builds collision-safe item IDs', () => {
    expect(sumCapital(SEED_DB.capital)).toEqual({ totalIn: 120000, totalOut: 500, netInvest: 119500 })
    expect(sumCapital(SEED_DB.capital, '2026-12-05')).toEqual({
      totalIn: 100000,
      totalOut: 0,
      netInvest: 100000
    })

    const originalCapital = [
      { txnId: 'CAP-001', date: '2026-12-05' },
      { txnId: 'CAP-002', date: '2026-12-06' },
      { txnId: 'CAP-003', date: '2026-12-06' }
    ]
    const sorted = sortCapitalRows(originalCapital)
    expect(sorted.map((r) => r.txnId)).toEqual(['CAP-003', 'CAP-002', 'CAP-001'])
    expect(sorted).not.toBe(originalCapital)
    expect(originalCapital.map((r) => r.txnId)).toEqual(['CAP-001', 'CAP-002', 'CAP-003'])

    const id1 = makeUniqueItemId('CARD', 'GP 59', ['CARD_GP_59'])
    const id2 = makeUniqueItemId('CARD', 'GP 59', ['CARD_GP_59', id1])
    expect(id1).toBe('CARD_GP_59_2')
    expect(id2).toBe('CARD_GP_59_3')
  })
})
