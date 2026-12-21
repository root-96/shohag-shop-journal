<script setup>
import { openDatePicker } from '../../utils/browser.js'
import { fmtDate, shiftIsoDate } from '../../utils/date.js'

const props = defineProps({
  id: { type: String, required: true },
  modelValue: { type: String, required: true },
  ariaLabel: { type: String, default: 'Select date' },
  required: { type: Boolean, default: false },
  flexFill: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])

function shift(days) {
  emit('update:modelValue', shiftIsoDate(props.modelValue, days))
}
</script>

<template>
  <div class="d-flex align-items-center" :class="flexFill ? 'gap-1' : 'gap-2'">
    <button type="button" class="btn btn-sm btn-outline-secondary" @click="shift(-1)" aria-label="Previous day">
      <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
    </button>
    <label class="date-picker-wrap" :class="{ 'flex-grow-1': flexFill }" :for="id">
      <i class="fa-regular fa-calendar me-1 text-secondary" aria-hidden="true"></i>
      <span class="num fw-semibold">{{ fmtDate(modelValue) }}</span>
      <input
        :id="id"
        type="date"
        :value="modelValue"
        :required="required"
        :aria-label="ariaLabel"
        @input="emit('update:modelValue', $event.target.value)"
        @click="openDatePicker($event)"
      >
    </label>
    <button type="button" class="btn btn-sm btn-outline-secondary" @click="shift(1)" aria-label="Next day">
      <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
    </button>
  </div>
</template>
