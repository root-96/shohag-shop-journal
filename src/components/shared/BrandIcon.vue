<script setup>
import { computed, shallowRef, watch } from 'vue'
import { brandColor, brandIcon } from '../../utils/format.js'

const { itemId, lazy = false } = defineProps({
  itemId: { type: String, required: true },
  lazy: { type: Boolean, default: false }
})

const failed = shallowRef(false)
const src = computed(() => brandIcon(itemId))

watch(src, () => {
  failed.value = false
})
</script>

<template>
  <img
    v-if="src && !failed"
    :src="src"
    alt=""
    width="24"
    height="24"
    class="brand-icon"
    :loading="lazy ? 'lazy' : undefined"
    @error="failed = true"
  >
  <span v-else class="brand-dot" :style="{ background: brandColor(itemId) }"></span>
</template>
