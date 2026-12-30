<script setup>
import { computed } from 'vue'
import { useAppStore } from '../composables/useAppStore.js'
import { fmtMoney, isZeroValue } from '../utils/format.js'
import { nonNeg } from '../utils/ledger.js'
import BrandIcon from './shared/BrandIcon.vue'
import DateStepper from './shared/DateStepper.vue'

const store = useAppStore()

const walletSections = computed(() => [
  {
    cat: 'MFS',
    title: 'MFS ওয়ালেট (বিকাশ / নগদ)',
    icon: 'fa-solid fa-wallet text-primary',
    cls: 'text-primary',
    total: store.liveMfsTotal,
    items: store.visibleMfsItems
  },
  {
    cat: 'SIM',
    title: 'SIM লোড (Flexiload)',
    icon: 'fa-solid fa-sim-card text-success',
    cls: 'text-success',
    total: store.liveSimTotal,
    items: store.visibleSimItems
  }
])
</script>

<template>
  <section id="panel-daily" role="tabpanel" aria-labelledby="tab-daily">
    <div class="ledger-card p-2 px-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2">
        <DateStepper id="daily-date" v-model="store.selectedDate" aria-label="Select closing date" />
        <span v-if="store.isTodayDate(store.selectedDate)" class="badge text-bg-primary">Today</span>
        <span class="badge" :class="store.isSavedDay ? 'text-bg-success' : 'text-bg-secondary'">
          {{ store.isSavedDay ? 'Saved' : 'New Entry' }}
        </span>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" @click="store.copyPreviousDay">
          <i class="fa-regular fa-copy me-1" aria-hidden="true"></i>গত দিনের ব্যালেন্স আনুন
        </button>
        <button type="button" class="btn btn-sm btn-outline-success text-nowrap" @click="store.copyWhatsAppSummary">
          <i class="fa-brands fa-whatsapp me-1" aria-hidden="true"></i>Copy Summary
        </button>
      </div>
    </div>

    <!-- 2-Column MFS & SIM (matches notebook layout) -->
    <div class="row g-3 mb-3">
      <div v-for="sec in walletSections" :key="sec.cat" class="col-12 col-md-6">
        <div class="ledger-card h-100">
          <div class="ledger-card-head d-flex justify-content-between align-items-center">
            <h2 class="h6 mb-0">
              <i :class="sec.icon" class="me-2" aria-hidden="true"></i>{{ sec.title }}
            </h2>
            <span class="num fw-bold" :class="sec.cls">{{ fmtMoney(sec.total) }}</span>
          </div>
          <div v-for="item in sec.items" :key="item.itemId" class="ledger-row">
            <label :for="'bal-' + item.itemId" class="d-flex align-items-center gap-2 min-w-0 text-truncate mb-0">
              <BrandIcon :item-id="item.itemId" />
              <span class="text-truncate fw-medium">{{ item.displayName }}</span>
              <span v-if="!item.active" class="badge badge-subtle border flex-shrink-0">Inactive</span>
            </label>
            <div class="input-group input-group-sm money-input">
              <span class="input-group-text">৳</span>
              <input
                :id="'bal-' + item.itemId"
                type="number"
                min="0"
                step="any"
                inputmode="decimal"
                class="form-control num fw-semibold"
                :class="{ 'input-dirty': store.isBalanceDirty(item.itemId), 'input-zero': isZeroValue(store.formBalances[item.itemId]) }"
                v-model.number="store.formBalances[item.itemId]"
                placeholder="0"
              >
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Minute Cards -->
    <div class="ledger-card mb-3">
      <div class="ledger-card-head d-flex justify-content-between align-items-center">
        <h2 class="h6 mb-0">
          <i class="fa-solid fa-ticket text-warning me-2" aria-hidden="true"></i>মিনিট কার্ড (পিস × রেট)
        </h2>
        <span class="num fw-bold">{{ fmtMoney(store.liveCardsTotal) }}</span>
      </div>
      <div v-for="item in store.visibleCardItems" :key="item.itemId" class="ledger-row flex-wrap">
        <label :for="'qty-' + item.itemId" class="d-flex align-items-center gap-2 min-w-0 mb-0">
          <BrandIcon :item-id="item.itemId" lazy />
          <div>
            <div class="fw-medium lh-sm">
              {{ item.displayName }}
              <span v-if="!item.active" class="badge badge-subtle border ms-1">Inactive</span>
            </div>
            <small class="text-secondary num">দর: {{ fmtMoney(store.cardRateFor(item)) }} / টি</small>
          </div>
        </label>
        <div class="d-flex align-items-center gap-2 ms-auto flex-nowrap">
          <div class="input-group input-group-sm flex-nowrap">
            <button
              type="button"
              class="btn btn-outline-secondary qty-stepper-btn"
              @click="store.stepCard(item.itemId, -1)"
              :aria-label="'Decrease ' + item.displayName + ' quantity'"
            >
              <i class="fa-solid fa-minus" aria-hidden="true"></i>
            </button>
            <input
              :id="'qty-' + item.itemId"
              type="number"
              min="0"
              step="1"
              inputmode="numeric"
              class="form-control qty-input num"
              :class="{ 'input-dirty': store.isCardQtyDirty(item.itemId), 'input-zero': isZeroValue(store.formCardQty[item.itemId]) }"
              v-model.number="store.formCardQty[item.itemId]"
              placeholder="0"
            >
            <button
              type="button"
              class="btn btn-outline-secondary qty-stepper-btn"
              @click="store.stepCard(item.itemId, 1)"
              :aria-label="'Increase ' + item.displayName + ' quantity'"
            >
              <i class="fa-solid fa-plus" aria-hidden="true"></i>
            </button>
          </div>
          <div class="text-end num fw-bold card-line-total text-nowrap">
            {{ fmtMoney(nonNeg(store.formCardQty[item.itemId]) * store.cardRateFor(item)) }}
          </div>
        </div>
      </div>
    </div>

    <!-- Cash & Notes -->
    <div class="ledger-card p-3 mb-3">
      <div class="row g-3 align-items-end">
        <div class="col-12 col-sm-5">
          <label for="cash-in-hand" class="form-label fw-semibold mb-1">
            <i class="fa-solid fa-money-bill-wave text-success me-1" aria-hidden="true"></i>ক্যাশে টাকা আছে (Cash in Hand)
          </label>
          <div class="input-group">
            <span class="input-group-text fw-bold">৳</span>
            <input
              id="cash-in-hand"
              type="number"
              min="0"
              step="any"
              inputmode="decimal"
              class="form-control form-control-lg num fw-bold"
              :class="{ 'input-dirty': store.isCashDirty, 'input-zero': isZeroValue(store.formCash) }"
              v-model.number="store.formCash"
              placeholder="0"
            >
          </div>
        </div>
        <div class="col-12 col-sm-7">
          <label for="daily-notes" class="form-label fw-semibold mb-1">নোট / মন্তব্য (Notes)</label>
          <input
            id="daily-notes"
            type="text"
            class="form-control form-control-lg"
            :class="{ 'input-dirty': store.isNotesDirty }"
            v-model.trim="store.formNotes"
            placeholder="যেমন: দিনের বিশেষ হিসাব বা বাকি"
            enterkeyhint="done"
          >
        </div>
      </div>
    </div>

    <!-- Desktop Save Row -->
    <div class="d-none d-md-flex justify-content-end gap-2">
      <button type="button" class="btn btn-success btn-lg px-4" :disabled="store.saving" @click="store.saveClosing">
        <i class="fa-solid me-2" :class="store.saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'" aria-hidden="true"></i>
        {{ store.saving ? 'Saving…' : 'Save Daily Closing' }}
      </button>
    </div>
  </section>
</template>
