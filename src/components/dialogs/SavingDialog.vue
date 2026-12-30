<script setup>
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
const dlg = useTemplateRef('dialogEl')

function syncDialog(active) {
  const el = dlg.value
  if (!el) return
  if (active) {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    if (!el.open && typeof el.showModal === 'function') el.showModal()
  } else if (el.open && typeof el.close === 'function') {
    el.close()
  }
}

watch(() => store.saving, syncDialog, { flush: 'sync' })

onMounted(() => {
  store.dialogRefs.saving = dlg.value
  syncDialog(store.saving)
})

onUnmounted(() => {
  const el = dlg.value
  if (el?.open && typeof el.close === 'function') el.close()
  if (store.dialogRefs.saving === el) store.dialogRefs.saving = null
})
</script>

<template>
  <dialog
    ref="dialogEl"
    class="native-dialog saving-dialog"
    closedby="none"
    aria-labelledby="saving-dialog-title"
    @cancel.prevent
  >
    <div class="p-4 text-center">
      <div class="spinner-border text-success saving-spinner mb-3" aria-hidden="true"></div>
      <h1 id="saving-dialog-title" class="h6 fw-bold mb-1">
        {{ store.savingLabel || 'ডাটা সেভ হচ্ছে…' }}
      </h1>
      <p class="small text-secondary mb-0" role="status" aria-live="polite">
        অনুগ্রহ করে অপেক্ষা করুন…
      </p>
    </div>
  </dialog>
</template>
