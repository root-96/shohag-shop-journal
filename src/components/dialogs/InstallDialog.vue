<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
const dlg = useTemplateRef('dialogEl')

onMounted(() => {
  store.dialogRefs.install = dlg.value
})

onUnmounted(() => {
  if (store.dialogRefs.install === dlg.value) store.dialogRefs.install = null
})
</script>

<template>
  <dialog ref="dialogEl" id="installModal" class="native-dialog" closedby="any" aria-labelledby="install-dialog-title">
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between gap-2">
      <h1 id="install-dialog-title" class="h5 mb-0 fw-bold">
        <i class="fa-solid fa-mobile-screen-button me-2 text-success" aria-hidden="true"></i>অ্যাপ ইনস্টল করুন (Install App)
      </h1>
      <form method="dialog">
        <button type="submit" value="cancel" class="btn-close" aria-label="Close"></button>
      </form>
    </div>
    <div class="p-3">
      <div class="d-flex align-items-center gap-3 mb-3">
        <img :src="'./icons/icon-192.png'" alt="" width="48" height="48" class="rounded-3 border flex-shrink-0">
        <div>
          <div class="fw-bold">{{ store.shopName }}</div>
          <p class="small text-secondary mb-0">
            হোম স্ক্রিনে শর্টকাট যোগ করে সরাসরি অ্যাপের মতো ব্যবহার করুন — সব হিসাব লাইভ Google Sheet-এ থাকবে (কোনো ডাটা ক্যাশ হবে না)।
          </p>
        </div>
      </div>
      <div v-if="store.canInstallPwa" class="d-flex gap-2">
        <button type="button" class="btn btn-sm btn-success flex-grow-1 fw-semibold" @click="store.installPwa">
          <i class="fa-solid fa-download me-1" aria-hidden="true"></i>অ্যাপ ইনস্টল করুন (Install App)
        </button>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="store.closeInstallModal">
          পরে (Not now)
        </button>
      </div>
      <div v-else>
        <p v-if="store.isIos" class="small text-secondary mb-3">
          iPhone / iPad-এ ইনস্টল করতে Safari-এর <strong>Share</strong> বাটনে ট্যাপ করে <strong>Add to Home Screen</strong> চাপুন।
        </p>
        <p v-else class="small text-secondary mb-3">
          অ্যান্ড্রয়েড ফোনে ইনস্টল করতে Chrome Menu (<strong>⋮</strong>) → <strong>Install app / Add to Home screen</strong> চাপুন।
        </p>
        <div class="d-flex justify-content-end">
          <button type="button" class="btn btn-sm btn-success fw-semibold" @click="store.closeInstallModal">
            বুঝেছি (Got it)
          </button>
        </div>
      </div>
    </div>
  </dialog>
</template>
