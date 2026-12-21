<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <main class="pin-gate d-flex align-items-center justify-content-center min-vh-100 p-3">
    <div class="ledger-card p-4 text-center" style="max-width:340px;width:100%">
      <div class="spinner-border text-success mb-3" role="status" aria-label="Loading live data"></div>
      <h1 class="h6 fw-bold mb-1">{{ store.shopName.value }}</h1>
      <p class="small text-secondary mb-0">Google Sheet থেকে লাইভ ডাটা লোড হচ্ছে...</p>
    </div>
  </main>
</template>
