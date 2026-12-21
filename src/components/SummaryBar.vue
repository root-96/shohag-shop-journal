<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <section class="reconcile-bar py-2" aria-label="Live summary">
    <div class="container-lg">
      <div class="row g-2 align-items-center text-center text-sm-start">
        <div class="col-6 col-md-3">
          <div class="reconcile-label">মোট টাকা (Total Assets)</div>
          <div class="reconcile-value num">{{ store.fmtMoney(store.liveTotalAssets.value) }}</div>
        </div>
        <div class="col-6 col-md-3">
          <div class="reconcile-label">নিট ইনভেস্ট (Net Invest)</div>
          <div class="reconcile-value num">{{ store.fmtMoney(store.liveNetInvest.value) }}</div>
        </div>
        <div class="col-6 col-md-3">
          <div class="reconcile-label">মোট লাভ / ক্ষতি (Overall)</div>
          <span
            class="badge num fs-6 fw-bold px-2 py-1"
            :class="store.liveOverallPL.value >= 0 ? 'profit-pill' : 'loss-pill'"
          >
            {{ store.fmtSigned(store.liveOverallPL.value) }}
          </span>
        </div>
        <div class="col-6 col-md-3">
          <div class="reconcile-label">দিনের লাভ / ক্ষতি (Day)</div>
          <span
            class="badge num fs-6 fw-bold px-2 py-1"
            :class="store.liveDailyPL.value >= 0 ? 'profit-pill' : 'loss-pill'"
          >
            {{ store.fmtSigned(store.liveDailyPL.value) }}
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
