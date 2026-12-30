<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import { useAppStore } from '../../composables/useAppStore.js'

const store = useAppStore()
const dlg = useTemplateRef('dialogEl')

onMounted(() => {
  store.dialogRefs.connect = dlg.value
})

onUnmounted(() => {
  if (store.dialogRefs.connect === dlg.value) store.dialogRefs.connect = null
})
</script>

<template>
  <dialog ref="dialogEl" id="connectModal" class="native-dialog" closedby="any" aria-labelledby="connect-dialog-title">
    <div class="p-3 border-bottom d-flex align-items-center justify-content-between gap-2">
      <div class="d-flex align-items-center gap-2">
        <h1 id="connect-dialog-title" class="h5 mb-0 fw-bold">
          <i class="fa-solid fa-link me-2 text-success" aria-hidden="true"></i>Google Sheet Sync
        </h1>
        <span class="badge badge-subtle border num fw-semibold version-badge">{{ store.APP_VERSION }}</span>
      </div>
      <form method="dialog">
        <button type="submit" value="cancel" class="btn-close" aria-label="Close"></button>
      </form>
    </div>
    <div class="p-3">
      <p v-if="store.allowLocalDemo" class="small text-secondary mb-2">
        স্থানীয়ভাবে টেস্ট করতে <strong>Local Demo</strong> চালু করতে পারেন, অথবা লাইভ Google Sheet-এর Apps Script Web App URL দিন:
      </p>
      <p v-else class="small text-secondary mb-2">
        লাইভ Google Sheet-এর সাথে সংযুক্ত আছে। প্রয়োজনে Apps Script Web App URL পরিবর্তন করুন:
      </p>
      <form @submit.prevent="store.connectSheet">
        <div class="mb-2">
          <label for="sync-url" class="form-label small fw-semibold">Apps Script Web App URL</label>
          <input
            id="sync-url"
            type="url"
            autocomplete="url"
            spellcheck="false"
            autocapitalize="none"
            class="form-control form-control-sm"
            :class="{ 'input-dirty': store.isSyncFieldDirty('url') }"
            v-model.trim="store.draftApiUrl"
            placeholder="https://script.google.com/macros/s/.../exec"
            required
          >
        </div>
        <div class="mb-3">
          <label for="sync-pin" class="form-label small fw-semibold">PIN (ঐচ্ছিক)</label>
          <input
            id="sync-pin"
            name="sync-pin"
            type="password"
            inputmode="numeric"
            autocomplete="current-password"
            spellcheck="false"
            autocapitalize="none"
            class="form-control form-control-sm"
            :class="{ 'input-dirty': store.isSyncFieldDirty('pin') }"
            v-model.trim="store.draftPin"
            placeholder="যদি Apps Script-এ APP_PIN সেট করা থাকে"
          >
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button type="submit" class="btn btn-sm btn-success" :disabled="!store.draftApiUrl || store.saving">
            Connect &amp; Sync
          </button>
          <button
            v-if="store.allowLocalDemo"
            type="button"
            class="btn btn-sm btn-outline-secondary"
            :disabled="store.saving"
            @click="store.useLocalMode"
          >
            Use Local Demo
          </button>
          <button
            v-if="store.allowLocalDemo"
            type="button"
            class="btn btn-sm btn-outline-danger ms-auto"
            :disabled="store.saving"
            @click="store.resetLocalDemo"
          >
            Reset Demo Data
          </button>
          <button
            v-if="!store.allowLocalDemo"
            type="button"
            class="btn btn-sm btn-outline-secondary ms-auto"
            @click="store.useDefaultSheet"
            :disabled="store.saving"
          >
            Reset Default URL
          </button>
        </div>
      </form>
      <div class="sync-dialog-meta mt-3 pt-2 border-top small text-secondary">
        <div class="num">Version <strong>{{ store.APP_VERSION }}</strong> · {{ store.APP_RELEASE_DATE }}</div>
        <div v-if="store.canInstallPwa" class="mt-2">
          <button type="button" class="btn btn-sm btn-outline-success w-100 fw-semibold" @click="store.installPwa">
            <i class="fa-solid fa-mobile-screen-button me-1" aria-hidden="true"></i>অ্যান্ড্রয়েড অ্যাপ ইনস্টল করুন (Install App)
          </button>
        </div>
        <div v-else-if="!store.isStandalone" class="mt-1">
          <i class="fa-solid fa-mobile-screen-button me-1" aria-hidden="true"></i>ফোনে ইনস্টল করতে Chrome Menu (⋮) → <strong>Add to Home screen / Install app</strong> চাপুন।
        </div>
      </div>
    </div>
  </dialog>
</template>
