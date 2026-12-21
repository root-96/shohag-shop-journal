<script setup>
import { useAppStore } from '../composables/useAppStore.js'
import ThemeToggleButton from './shared/ThemeToggleButton.vue'

const store = useAppStore()
</script>

<template>
  <main class="pin-gate d-flex align-items-center justify-content-center min-vh-100 p-3">
    <div class="ledger-card p-4 w-100" style="max-width:360px">
      <div class="text-center mb-3">
        <span class="badge rounded-3 p-3 mb-2" style="background:#0F766E">
          <i class="fa-solid fa-lock fs-4" aria-hidden="true"></i>
        </span>
        <h1 class="h5 fw-bold mb-1">{{ store.shopName }}</h1>
        <p id="pin-hint" class="small text-secondary mb-0">আজকের হিসাব দেখতে পিন দিন (দিনে একবার)</p>
      </div>
      <form @submit.prevent="store.unlockWithPin">
        <label for="pin-login" class="visually-hidden">Daily PIN</label>
        <div class="input-group input-group-lg mb-2">
          <input
            id="pin-login"
            name="pin"
            :type="store.showPin ? 'text' : 'password'"
            inputmode="numeric"
            maxlength="8"
            autocomplete="current-password"
            enterkeyhint="go"
            spellcheck="false"
            autocapitalize="none"
            required
            :aria-invalid="Boolean(store.pinError)"
            :aria-describedby="store.pinError ? 'pin-error-msg' : 'pin-hint'"
            class="form-control text-center num fw-bold pin-input"
            v-model.trim="store.pinInput"
            placeholder="••••"
            autofocus
          >
          <button
            type="button"
            class="btn btn-outline-secondary"
            :aria-pressed="store.showPin"
            :aria-label="store.showPin ? 'Hide PIN' : 'Show PIN'"
            @click="store.showPin = !store.showPin"
          >
            <i class="fa-regular" :class="store.showPin ? 'fa-eye-slash' : 'fa-eye'" aria-hidden="true"></i>
          </button>
        </div>
        <div v-if="store.pinError" id="pin-error-msg" role="alert" aria-live="assertive" class="alert alert-danger py-2 small text-center mb-2">
          {{ store.pinError }}
        </div>
        <button type="submit" class="btn btn-success btn-lg w-100 fw-semibold" :disabled="store.pinChecking">
          <i class="fa-solid me-2" :class="store.pinChecking ? 'fa-spinner fa-spin' : 'fa-unlock'" aria-hidden="true"></i>
          {{ store.pinChecking ? 'যাচাই হচ্ছে...' : 'আনলক করুন (Unlock)' }}
        </button>
      </form>
      <div class="d-flex justify-content-between align-items-center mt-3 pt-2 border-top small text-secondary">
        <span><i class="fa-solid fa-shield-halved me-1" aria-hidden="true"></i>{{ store.modeLabel }}</span>
        <div class="d-flex align-items-center gap-2">
          <ThemeToggleButton compact />
          <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" @click="store.openConnectModal">
            Google Sheet Sync
          </button>
        </div>
      </div>
    </div>
  </main>
</template>
