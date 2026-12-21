<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <div v-if="store.activeTab.value === 'daily'" class="mobile-save-dock d-md-none">
    <button
      type="button"
      class="btn btn-success w-100 fw-semibold"
      :disabled="store.saving.value"
      @click="store.saveClosing"
    >
      <i class="fa-solid me-2" :class="store.saving.value ? 'fa-spinner fa-spin' : 'fa-floppy-disk'" aria-hidden="true"></i>
      {{ store.saving.value ? 'Saving...' : 'Save Daily Closing (' + store.fmtMoney(store.liveTotalAssets.value) + ')' }}
    </button>
  </div>
</template>
