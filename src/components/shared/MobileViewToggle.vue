<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <button
    type="button"
    class="btn btn-sm btn-outline-secondary d-md-none"
    @click="store.toggleMobileTableView"
    :aria-label="store.mobileTableView === 'cards' ? 'Switch to Table view' : 'Switch to Cards view'"
  >
    <i class="fa-solid me-1" :class="store.mobileTableView === 'cards' ? 'fa-table' : 'fa-list'" aria-hidden="true"></i>
    {{ store.mobileTableView === 'cards' ? 'Table' : 'Cards' }}
  </button>
</template>
