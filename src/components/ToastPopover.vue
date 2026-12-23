<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
const el = useTemplateRef('toastEl')

onMounted(() => {
  store.dialogRefs.toast = el.value
})

onUnmounted(() => {
  if (store.dialogRefs.toast === el.value) store.dialogRefs.toast = null
})
</script>

<template>
  <div
    ref="toastEl"
    popover="manual"
    role="status"
    aria-live="polite"
    class="app-toast"
    :class="['toast-' + store.toastState.type, { 'toast-open': store.toastState.open }]"
  >
    <div class="d-flex align-items-center gap-2">
      <i class="fa-solid" :class="store.toastIcon" aria-hidden="true"></i>
      <span>{{ store.toastState.title }}</span>
    </div>
  </div>
</template>
