<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <button
    type="button"
    class="btn btn-sm btn-outline-secondary d-md-none"
    @click="store.toggleMobileTableView"
    :aria-pressed="store.mobileTableView === 'table'"
    :aria-label="store.mobileTableView === 'cards' ? 'Switch to table view' : 'Switch to card view'"
  >
    <i class="fa-solid me-1" :class="store.mobileTableView === 'cards' ? 'fa-table' : 'fa-list'" aria-hidden="true"></i>
    {{ store.mobileTableView === 'cards' ? 'Table' : 'Cards' }}
  </button>
</template>
