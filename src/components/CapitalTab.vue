<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import { fmtDate } from '../utils/date.js'
import { fmtMoney, isZeroValue } from '../utils/format.js'
import DateStepper from './shared/DateStepper.vue'
import MobileViewToggle from './shared/MobileViewToggle.vue'

const store = useAppStore()
</script>

<template>
  <section id="panel-capital" role="tabpanel" aria-labelledby="tab-capital">
    <div class="ledger-card p-3 mb-3">
      <h2 class="h6 fw-bold mb-3">
        <i class="fa-solid fa-arrow-right-arrow-left text-primary me-2" aria-hidden="true"></i>ইনভেস্ট যোগ বা উত্তোলন / খরচ (Capital In / Out)
      </h2>
      <form class="row g-2 align-items-end" @submit.prevent="store.addCapital">
        <div class="col-12 col-md-3">
          <label for="cap-date" class="form-label small mb-1">
            তারিখ
            <span v-if="store.isTodayDate(store.capForm.date)" class="badge text-bg-primary ms-1">Today</span>
          </label>
          <DateStepper
            id="cap-date"
            v-model="store.capForm.date"
            aria-label="Capital transaction date"
            required
            flex-fill
            :dirty="store.isCapFieldDirty('date')"
          />
        </div>
        <div class="col-6 col-md-2">
          <label for="cap-dir" class="form-label small mb-1">ধরন (IN/OUT)</label>
          <select id="cap-dir" class="form-select form-select-sm" :class="{ 'input-dirty': store.isCapFieldDirty('direction') }" v-model="store.capForm.direction">
            <option value="IN">IN (ইনভেস্ট +)</option>
            <option value="OUT">OUT (উত্তোলন / খরচ -)</option>
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label for="cap-amount" class="form-label small mb-1">টাকা (৳)</label>
          <input
            id="cap-amount"
            type="number"
            min="1"
            step="any"
            inputmode="decimal"
            class="form-control form-control-sm num fw-semibold"
            :class="{ 'input-dirty': store.isCapFieldDirty('amount'), 'input-zero': isZeroValue(store.capForm.amount) }"
            v-model.number="store.capForm.amount"
            placeholder="0"
            required
          >
        </div>
        <div class="col-6 col-md-2">
          <label for="cap-type" class="form-label small mb-1">খাত (Type)</label>
          <select id="cap-type" class="form-select form-select-sm" :class="{ 'input-dirty': store.isCapFieldDirty('type') }" v-model="store.capForm.type">
            <option v-for="tp in store.capitalTypes" :key="tp" :value="tp">{{ tp }}</option>
          </select>
        </div>
        <div class="col-6 col-md-3">
          <label for="cap-channel" class="form-label small mb-1">মাধ্যম</label>
          <select id="cap-channel" class="form-select form-select-sm" :class="{ 'input-dirty': store.isCapFieldDirty('channel') }" v-model="store.capForm.channel">
            <option v-for="ch in store.capitalChannels" :key="ch" :value="ch">{{ ch }}</option>
          </select>
        </div>
        <div class="col-12 col-md-9">
          <label for="cap-note" class="visually-hidden">Transaction note</label>
          <input
            id="cap-note"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'input-dirty': store.isCapFieldDirty('note') }"
            v-model.trim="store.capForm.note"
            placeholder="নোট (যেমন: পরে ইনভেস্ট যোগ বা দোকান ভাড়া)"
            enterkeyhint="done"
          >
        </div>
        <div class="col-12 col-md-3">
          <button type="submit" class="btn btn-sm btn-primary w-100 fw-semibold" :disabled="store.saving">
            <i class="fa-solid fa-plus me-1" aria-hidden="true"></i>যোগ করুন
          </button>
        </div>
      </form>
    </div>

    <div class="ledger-card">
      <div class="ledger-card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 id="capital-table-title" class="h6 mb-0">লেনদেন তালিকা ({{ store.db.capital.length }})</h2>
        <div class="d-flex align-items-center gap-2">
          <span class="num fw-bold">নিট ইনভেস্ট: {{ fmtMoney(store.totalCapIn - store.totalCapOut) }}</span>
          <MobileViewToggle />
        </div>
      </div>
      <div
        class="table-wrap"
        :class="{ 'mobile-cards': store.mobileTableView === 'cards' }"
        tabindex="0"
        role="region"
        aria-labelledby="capital-table-title"
      >
        <table class="table table-hover align-middle mb-0 small">
          <caption class="visually-hidden">Capital In and Out transaction history</caption>
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">তারিখ</th>
              <th scope="col">ধরন</th>
              <th scope="col">খাত</th>
              <th scope="col">মাধ্যম</th>
              <th scope="col">নোট</th>
              <th scope="col" class="text-end">টাকা</th>
              <th scope="col"><span class="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in store.db.capital" :key="c.txnId">
              <th scope="row" class="num text-secondary">{{ c.txnId }}</th>
              <td data-label="তারিখ" class="num">{{ fmtDate(c.date) }}</td>
              <td data-label="ধরন">
                <span class="badge" :class="c.direction === 'IN' ? 'text-bg-success' : 'text-bg-danger'">{{ c.direction }}</span>
              </td>
              <td data-label="খাত">{{ c.type }}</td>
              <td data-label="মাধ্যম">{{ c.channel }}</td>
              <td data-label="নোট" class="text-secondary">{{ c.note || '—' }}</td>
              <td data-label="টাকা" class="text-end num fw-bold" :class="c.direction === 'IN' ? 'text-profit' : 'text-loss'">
                {{ c.direction === 'IN' ? '+' : '-' }}{{ fmtMoney(c.amount) }}
              </td>
              <td data-label="মুছুন" class="text-end">
                <button
                  type="button"
                  class="btn btn-sm btn-link text-danger p-0 icon-action-btn"
                  :disabled="store.saving"
                  @click="store.deleteCapital(c.txnId)"
                  :aria-label="'Delete ' + c.txnId"
                >
                  <i class="fa-regular fa-trash-can" aria-hidden="true"></i>
                </button>
              </td>
            </tr>
            <tr v-if="!store.db.capital.length">
              <td colspan="8" class="text-center text-secondary py-4">কোনো লেনদেন পাওয়া যায়নি</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
