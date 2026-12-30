<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import ThemeToggleButton from './shared/ThemeToggleButton.vue'

const store = useAppStore()
</script>

<template>
  <header class="topbar">
    <a href="#main-content" class="skip-link visually-hidden-focusable">মূল অংশে যান (Skip to content)</a>
    <div class="container-lg d-flex align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2 min-w-0">
        <span class="badge rounded-2 px-2 py-2 brand-badge flex-shrink-0">
          <i class="fa-solid fa-book-open" aria-hidden="true"></i>
        </span>
        <div class="min-w-0">
          <h1 class="h6 fw-bold lh-sm mb-0 text-truncate" translate="no">{{ store.shopName }}</h1>
          <div class="small text-secondary lh-1 text-truncate">দৈনিক হিসাব খাতা</div>
        </div>
      </div>
      <div class="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-0">
        <span class="badge" :class="store.isOnline ? 'badge-subtle border' : 'text-bg-warning'">
          <i class="fa-solid" :class="store.isOnline ? 'fa-wifi text-success' : 'fa-plane'" aria-hidden="true"></i>
          <span class="d-none d-sm-inline ms-1">{{ store.isOnline ? 'Online' : 'Offline' }}</span>
        </span>
        <button v-if="store.canInstallPwa" type="button" class="btn btn-sm btn-success text-nowrap" @click="store.installPwa">
          <i class="fa-solid fa-mobile-screen-button me-sm-1" aria-hidden="true"></i>
          <span class="d-none d-sm-inline">Install</span>
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" @click="store.openConnectModal" :aria-label="store.modeLabel">
          <i class="fa-solid fa-table-cells me-sm-1" aria-hidden="true"></i>
          <span class="d-none d-sm-inline">{{ store.modeLabel }}</span>
        </button>
        <ThemeToggleButton />
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @click="store.refreshLive"
          :disabled="store.syncing || store.saving"
          aria-label="Sync live data"
        >
          <i class="fa-solid fa-rotate" :class="{ 'fa-spin': store.syncing }" aria-hidden="true"></i>
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.lockNow" aria-label="Lock app">
          <i class="fa-solid fa-lock" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </header>
</template>
