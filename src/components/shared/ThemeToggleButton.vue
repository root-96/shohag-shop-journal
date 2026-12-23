<script setup>
import { useAppStore } from '../../composables/useAppStore.js'

const { compact = false } = defineProps({
  compact: { type: Boolean, default: false }
})

const store = useAppStore()
</script>

<template>
  <button
    type="button"
    class="btn btn-sm btn-outline-secondary"
    :class="{ 'py-0 px-2': compact }"
    @click="store.toggleTheme"
    :aria-label="store.resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
    :title="store.resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'"
  >
    <i class="fa-solid" :class="store.resolvedTheme === 'dark' ? 'fa-sun text-warning' : 'fa-moon'" aria-hidden="true"></i>
  </button>
</template>
