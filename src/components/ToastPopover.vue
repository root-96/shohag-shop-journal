<script setup>
import { onMounted, ref } from 'vue'
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
const el = ref(null)

onMounted(() => {
  store.dialogRefs.toast = el.value
})
</script>

<template>
  <div
    ref="el"
    popover="manual"
    role="status"
    aria-live="polite"
    class="app-toast"
    :class="['toast-' + store.toastState.type, { 'toast-open': store.toastState.open }]"
  >
    <div class="d-flex align-items-center gap-2">
      <i class="fa-solid" :class="store.toastIcon.value" aria-hidden="true"></i>
      <span>{{ store.toastState.title }}</span>
    </div>
  </div>
</template>
