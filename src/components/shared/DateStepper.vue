<script setup>
import { openDatePicker } from '../../utils/browser.js'
import { fmtDate, shiftIsoDate } from '../../utils/date.js'

const {
  id,
  ariaLabel = 'Select date',
  required = false,
  flexFill = false,
  dirty = false
} = defineProps({
  id: { type: String, required: true },
  ariaLabel: { type: String, default: 'Select date' },
  required: { type: Boolean, default: false },
  flexFill: { type: Boolean, default: false },
  dirty: { type: Boolean, default: false }
})

const date = defineModel({ type: String, required: true })

function shift(days) {
  date.value = shiftIsoDate(date.value, days)
}

function onInput(e) {
  const val = String(e.target.value || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    date.value = val
  } else {
    e.target.value = date.value
  }
}
</script>

<template>
  <div class="d-flex align-items-center" :class="flexFill ? 'gap-1' : 'gap-2'">
    <button type="button" class="btn btn-sm btn-outline-secondary" @click="shift(-1)" aria-label="Previous day">
      <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
    </button>
    <span class="date-picker-wrap" :class="{ 'flex-grow-1': flexFill, 'input-dirty': dirty }">
      <i class="fa-regular fa-calendar me-1 text-secondary" aria-hidden="true"></i>
      <span class="num fw-semibold">{{ fmtDate(date) }}</span>
      <input
        :id="id"
        type="date"
        :value="date"
        :required="required"
        :aria-label="ariaLabel"
        @input="onInput"
        @click="openDatePicker($event)"
      >
    </span>
    <button type="button" class="btn btn-sm btn-outline-secondary" @click="shift(1)" aria-label="Next day">
      <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
    </button>
  </div>
</template>
