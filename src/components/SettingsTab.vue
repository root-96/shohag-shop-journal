<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import { isZeroValue } from '../utils/format.js'
import BrandIcon from './shared/BrandIcon.vue'

const store = useAppStore()
</script>

<template>
  <section id="panel-settings" role="tabpanel" aria-labelledby="tab-settings">
    <div class="ledger-card p-3 mb-3">
      <search aria-label="Filter settings items">
        <div class="d-flex flex-wrap gap-2 align-items-center justify-content-between">
          <div class="cat-scroller" role="group" aria-label="Category filter">
            <button
              v-for="cat in ['ALL', 'MFS', 'SIM', 'CARD']"
              :key="cat"
              type="button"
              class="btn btn-sm text-nowrap"
              :class="store.settingsFilter === cat ? 'btn-success' : 'btn-outline-secondary'"
              :aria-pressed="store.settingsFilter === cat"
              @click="store.settingsFilter = cat"
            >
              {{ cat }} ({{ store.categoryCounts[cat] }})
            </button>
          </div>
          <div class="d-flex gap-2 flex-grow-1 justify-content-sm-end settings-actions">
            <label for="settings-search" class="visually-hidden">Search items</label>
            <input
              id="settings-search"
              type="search"
              class="form-control form-control-sm settings-search"
              v-model.trim="store.settingsQuery"
              placeholder="নাম দিয়ে খুঁজুন…"
              spellcheck="false"
              enterkeyhint="search"
            >
            <button type="button" class="btn btn-sm btn-success text-nowrap flex-shrink-0" :disabled="store.saving" @click="store.saveSettings()">
              <i class="fa-solid fa-check me-1" aria-hidden="true"></i>Save Settings
            </button>
          </div>
        </div>
      </search>
    </div>

    <div class="ledger-card mb-3">
      <div v-for="s in store.filteredSettings" :key="s.itemId" class="ledger-row">
        <div class="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
          <div class="form-check form-switch mb-0">
            <input
              :id="'sw-' + s.itemId"
              class="form-check-input"
              :class="{ 'input-dirty': store.isSettingFieldDirty(s, 'active') }"
              type="checkbox"
              v-model="s.active"
              :aria-label="'Toggle ' + s.displayName"
            >
          </div>
          <BrandIcon :item-id="s.itemId" lazy />
          <label :for="'sw-' + s.itemId" class="min-w-0 mb-0">
            <div class="fw-semibold text-truncate">
              {{ s.displayName }}
              <span class="badge badge-subtle border ms-1">{{ s.category }}</span>
            </div>
            <small class="text-secondary">{{ s.note || s.itemId }}</small>
          </label>
        </div>
        <div class="input-group input-group-sm price-input">
          <span class="input-group-text">৳</span>
          <input
            :id="'price-' + s.itemId"
            type="number"
            min="0"
            step="any"
            inputmode="decimal"
            class="form-control num"
            :class="{ 'input-dirty': store.isSettingFieldDirty(s, 'unitPrice'), 'input-zero': isZeroValue(s.unitPrice) }"
            v-model.number="s.unitPrice"
            :aria-label="s.displayName + ' unit price'"
          >
        </div>
      </div>
    </div>

    <!-- Add New Item -->
    <div class="ledger-card p-3 mb-3">
      <h2 class="h6 fw-bold mb-2">
        <i class="fa-solid fa-circle-plus me-1" aria-hidden="true"></i>নতুন আইটেম / কার্ড যোগ করুন
      </h2>
      <form class="row g-2 align-items-end" @submit.prevent="store.addSettingItem">
        <div class="col-4 col-md-2">
          <label for="new-cat" class="visually-hidden">Category</label>
          <select id="new-cat" class="form-select form-select-sm" :class="{ 'input-dirty': store.isNewItemFieldDirty('category') }" v-model="store.newItem.category">
            <option value="MFS">MFS</option>
            <option value="SIM">SIM</option>
            <option value="CARD">CARD</option>
          </select>
        </div>
        <div class="col-8 col-md-4">
          <label for="new-name" class="visually-hidden">Item Name</label>
          <input
            id="new-name"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'input-dirty': store.isNewItemFieldDirty('displayName') }"
            v-model.trim="store.newItem.displayName"
            placeholder="নাম (যেমন: GP ৫৯৳ মিনিট কার্ড)"
            required
          >
        </div>
        <div class="col-4 col-md-2">
          <label for="new-price" class="visually-hidden">Unit Price</label>
          <input
            id="new-price"
            type="number"
            min="1"
            step="any"
            inputmode="decimal"
            class="form-control form-control-sm num"
            :class="{ 'input-dirty': store.isNewItemFieldDirty('unitPrice'), 'input-zero': isZeroValue(store.newItem.unitPrice) }"
            v-model.number="store.newItem.unitPrice"
            placeholder="দর"
            required
          >
        </div>
        <div class="col-8 col-md-2">
          <label for="new-note" class="visually-hidden">Note</label>
          <input
            id="new-note"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'input-dirty': store.isNewItemFieldDirty('note') }"
            v-model.trim="store.newItem.note"
            placeholder="নোট"
          >
        </div>
        <div class="col-12 col-md-2">
          <button type="submit" class="btn btn-sm btn-outline-primary w-100" :disabled="store.saving">Add Item</button>
        </div>
      </form>
    </div>

    <!-- Daily PIN Update -->
    <div class="ledger-card p-3 mb-3">
      <h2 class="h6 fw-bold mb-2">
        <i class="fa-solid fa-key me-1" aria-hidden="true"></i>দৈনিক পিন পরিবর্তন (App_PIN)
      </h2>
      <form class="row g-2 align-items-center" @submit.prevent="store.updateAppPin">
        <div class="col-7 col-sm-4">
          <label for="new-pin-input" class="visually-hidden">New Daily PIN</label>
          <input
            id="new-pin-input"
            name="new-pin"
            type="password"
            inputmode="numeric"
            maxlength="8"
            pattern="\d{4,8}"
            autocomplete="new-password"
            enterkeyhint="done"
            spellcheck="false"
            autocapitalize="none"
            class="form-control form-control-sm num"
            :class="{ 'input-dirty': Boolean(store.newPin) }"
            v-model.trim="store.newPin"
            placeholder="নতুন ৪-৮ সংখ্যার পিন"
            required
          >
        </div>
        <div class="col-5 col-sm-3">
          <button type="submit" class="btn btn-sm btn-outline-secondary w-100" :disabled="store.saving">
            Update PIN
          </button>
        </div>
        <div class="col-12 col-sm-5 small text-secondary">
          পিন দিনে একবার যাচাই হয় এবং Sheet-এর <code>Settings!I5:J5</code>-এ সংরক্ষিত থাকে।
        </div>
      </form>
    </div>

    <!-- Theme Preference -->
    <div class="ledger-card p-3">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h2 class="h6 fw-bold mb-0">
            <i class="fa-solid fa-circle-half-stroke me-1" aria-hidden="true"></i>থিম (Appearance)
          </h2>
          <small class="text-secondary">
            System ({{ store.systemTheme === 'dark' ? 'Dark' : 'Light' }}) অথবা নির্দিষ্ট থিম বেছে নিন
          </small>
        </div>
        <div class="btn-group btn-group-sm" role="group" aria-label="Color theme">
          <button
            type="button"
            class="btn"
            :class="store.themePref === 'system' ? 'btn-success' : 'btn-outline-secondary'"
            :aria-pressed="store.themePref === 'system'"
            @click="store.setTheme('system')"
          >
            <i class="fa-solid fa-desktop me-1" aria-hidden="true"></i>System
          </button>
          <button
            type="button"
            class="btn"
            :class="store.themePref === 'light' ? 'btn-success' : 'btn-outline-secondary'"
            :aria-pressed="store.themePref === 'light'"
            @click="store.setTheme('light')"
          >
            <i class="fa-solid fa-sun me-1" aria-hidden="true"></i>Light
          </button>
          <button
            type="button"
            class="btn"
            :class="store.themePref === 'dark' ? 'btn-success' : 'btn-outline-secondary'"
            :aria-pressed="store.themePref === 'dark'"
            @click="store.setTheme('dark')"
          >
            <i class="fa-solid fa-moon me-1" aria-hidden="true"></i>Dark
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
