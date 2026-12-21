<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <div role="tablist" aria-label="Journal sections" class="nav nav-pills nav-fill gap-1 mb-3">
    <button
      v-for="(t, idx) in store.tabs"
      :key="t.id"
      type="button"
      role="tab"
      :id="'tab-' + t.id"
      :aria-selected="store.activeTab.value === t.id"
      :tabindex="store.activeTab.value === t.id ? 0 : -1"
      class="nav-link text-nowrap"
      :class="{ active: store.activeTab.value === t.id }"
      @click="store.activeTab.value = t.id"
      @keydown="store.onTabKeydown($event, idx)"
    >
      <i :class="t.icon" class="me-1" aria-hidden="true"></i>{{ t.label }}
    </button>
  </div>
</template>
