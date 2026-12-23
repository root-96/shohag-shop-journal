<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import { fmtMoney, fmtSigned } from '../utils/format.js'

const store = useAppStore()
</script>

<template>
  <section class="reconcile-bar py-2" aria-label="Live summary">
    <div class="container-lg">
      <div class="row g-2 align-items-center text-center text-sm-start">
        <div class="col-6 col-md-3">
          <div class="reconcile-label">মোট টাকা (Total Assets)</div>
          <div class="reconcile-value num">{{ fmtMoney(store.liveTotalAssets) }}</div>
        </div>
        <div class="col-6 col-md-3">
          <div class="reconcile-label">নিট ইনভেস্ট (Net Invest)</div>
          <div class="reconcile-value num">{{ fmtMoney(store.liveNetInvest) }}</div>
        </div>
        <div class="col-6 col-md-3">
          <div class="reconcile-label">মোট লাভ / ক্ষতি (Overall)</div>
          <span
            class="badge num fs-6 fw-bold px-2 py-1"
            :class="store.liveOverallPL >= 0 ? 'profit-pill' : 'loss-pill'"
          >
            {{ fmtSigned(store.liveOverallPL) }}
          </span>
        </div>
        <div class="col-6 col-md-3">
          <div class="reconcile-label">দিনের লাভ / ক্ষতি (Day)</div>
          <span
            class="badge num fs-6 fw-bold px-2 py-1"
            :class="store.liveDailyPL >= 0 ? 'profit-pill' : 'loss-pill'"
          >
            {{ fmtSigned(store.liveDailyPL) }}
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
