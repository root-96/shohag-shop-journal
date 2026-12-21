<script setup>
import { computed, ref, watch } from 'vue'
import { brandColor, brandIcon } from '../../utils/format.js'

const props = defineProps({
  itemId: { type: String, required: true },
  lazy: { type: Boolean, default: false }
})

const failed = ref(false)
const src = computed(() => brandIcon(props.itemId))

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
