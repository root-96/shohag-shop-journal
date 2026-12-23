<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import { fmtMoney } from '../utils/format.js'

const store = useAppStore()
</script>

<template>
  <div v-if="store.activeTab === 'daily'" class="mobile-save-dock d-md-none">
    <button
      type="button"
      class="btn btn-success w-100 fw-semibold"
      :disabled="store.saving"
      @click="store.saveClosing"
    >
      <i class="fa-solid me-2" :class="store.saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'" aria-hidden="true"></i>
      {{ store.saving ? 'Saving...' : 'Save Daily Closing (' + fmtMoney(store.liveTotalAssets) + ')' }}
    </button>
  </div>
</template>
