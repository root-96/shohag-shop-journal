<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import { fmtDate } from '../utils/date.js'
import { fmtMoney, fmtSigned } from '../utils/format.js'
import MobileViewToggle from './shared/MobileViewToggle.vue'

const store = useAppStore()
</script>

<template>
  <section id="panel-history" role="tabpanel" aria-labelledby="tab-history">
    <div class="row g-2 mb-3">
      <div v-for="kpi in store.summaryKpis" :key="kpi.label" class="col-6 col-md-3">
        <div class="ledger-card p-3 h-100">
          <div class="small text-secondary">{{ kpi.label }}</div>
          <div class="fs-5 fw-bold num mt-1" :class="kpi.cls">{{ kpi.val }}</div>
        </div>
      </div>
    </div>

    <div class="ledger-card">
      <div class="ledger-card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 id="journal-table-title" class="h6 mb-0">
          <i class="fa-solid fa-calendar-days me-2" aria-hidden="true"></i>দৈনিক জার্ণাল (Daily Journal)
        </h2>
        <div class="d-flex align-items-center gap-2">
          <small class="text-secondary d-none d-md-inline">তারিখে ক্লিক করে এডিট করুন</small>
          <MobileViewToggle />
        </div>
      </div>
      <div
        class="table-wrap"
        :class="{ 'mobile-cards': store.mobileTableView === 'cards' }"
        tabindex="0"
        role="region"
        aria-labelledby="journal-table-title"
      >
        <table class="table table-hover align-middle mb-0 small">
          <caption class="visually-hidden">Daily journal reconciliation history</caption>
          <thead>
            <tr>
              <th scope="col">তারিখ</th>
              <th scope="col" class="text-end">MFS</th>
              <th scope="col" class="text-end">SIM</th>
              <th scope="col" class="text-end">কার্ড</th>
              <th scope="col" class="text-end">ক্যাশ</th>
              <th scope="col" class="text-end">মোট টাকা</th>
              <th scope="col" class="text-end">নিট ইনভেস্ট</th>
              <th scope="col" class="text-end">মোট লাভ</th>
              <th scope="col" class="text-end">দিনের লাভ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in store.journalRows" :key="row.date">
              <th scope="row" class="num fw-semibold">
                <button
                  type="button"
                  class="btn btn-link btn-sm p-0 num fw-semibold text-decoration-none"
                  @click="store.openDate(row.date)"
                >
                  {{ fmtDate(row.date) }}
                </button>
              </th>
              <td data-label="MFS" class="text-end num">{{ fmtMoney(row.mfsTotal) }}</td>
              <td data-label="SIM" class="text-end num">{{ fmtMoney(row.simTotal) }}</td>
              <td data-label="কার্ড" class="text-end num">{{ fmtMoney(row.cardsTotal) }}</td>
              <td data-label="ক্যাশ" class="text-end num">{{ fmtMoney(row.cashInHand) }}</td>
              <td data-label="মোট টাকা" class="text-end num fw-bold">{{ fmtMoney(row.totalAssets) }}</td>
              <td data-label="নিট ইনভেস্ট" class="text-end num">{{ fmtMoney(row.netInvest) }}</td>
              <td data-label="মোট লাভ" class="text-end num fw-bold" :class="row.overallProfitLoss >= 0 ? 'text-profit' : 'text-loss'">
                {{ fmtSigned(row.overallProfitLoss) }}
              </td>
              <td data-label="দিনের লাভ" class="text-end num fw-bold" :class="row.dailyProfitLoss >= 0 ? 'text-profit' : 'text-loss'">
                {{ fmtSigned(row.dailyProfitLoss) }}
              </td>
            </tr>
            <tr v-if="!store.journalRows.length">
              <td colspan="9" class="text-center text-secondary py-4">কোনো হিসাব পাওয়া যায়নি</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
