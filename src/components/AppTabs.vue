<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <nav aria-label="Journal sections" class="mb-3">
    <div role="tablist" class="nav nav-pills flex-nowrap gap-1 gap-sm-2 tab-scroller">
      <button
        v-for="(t, idx) in store.tabs"
        :key="t.id"
        type="button"
        role="tab"
        :id="'tab-' + t.id"
        :aria-controls="'panel-' + t.id"
        :aria-selected="store.activeTab === t.id"
        :tabindex="store.activeTab === t.id ? 0 : -1"
        class="nav-link text-nowrap flex-shrink-0 flex-sm-fill"
        :class="{ active: store.activeTab === t.id }"
        @click="store.activeTab = t.id"
        @keydown="store.onTabKeydown($event, idx)"
      >
        <i :class="t.icon" class="me-1" aria-hidden="true"></i>{{ t.label }}
      </button>
    </div>
  </nav>
</template>
