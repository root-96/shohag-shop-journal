<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
const dlg = useTemplateRef('dialogEl')

onMounted(() => {
  store.dialogRefs.confirm = dlg.value
})

onUnmounted(() => {
  if (store.dialogRefs.confirm === dlg.value) store.dialogRefs.confirm = null
})
</script>

<template>
  <dialog ref="dialogEl" class="native-dialog" closedby="any" aria-labelledby="confirm-dialog-title">
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
      <h1 id="confirm-dialog-title" class="h5 mb-0 fw-bold">{{ store.confirmState.title }}</h1>
      <form method="dialog">
        <button type="submit" value="cancel" class="btn-close" aria-label="Close"></button>
      </form>
    </div>
    <div class="p-3">
      <p class="mb-3 text-secondary">{{ store.confirmState.message }}</p>
      <form method="dialog" class="d-flex justify-content-end gap-2">
        <button
          v-if="store.confirmState.cancelText"
          type="submit"
          value="cancel"
          class="btn btn-sm btn-outline-secondary"
          autofocus
        >
          {{ store.confirmState.cancelText }}
        </button>
        <button
          type="submit"
          value="confirm"
          class="btn btn-sm"
          :class="store.confirmState.danger ? 'btn-danger' : 'btn-success'"
          :autofocus="!store.confirmState.cancelText"
        >
          {{ store.confirmState.confirmText }}
        </button>
      </form>
    </div>
  </dialog>
</template>
