<script setup lang="ts">
/**
 * Single-choice chips. Pressing the active chip, or "All", clears the choice (empty string). Scrolls sideways on phones.
 * In a /manage page a new choice brings the list back into view if the window has scrolled past it (useInPageReveal).
 */
export interface Chip {
  value: string
  label: string
  count?: number
  color?: string
}
defineProps<{ options: Chip[]; label: string; allLabel?: string }>()
const model = defineModel<string>({ default: '' })
const root = ref<HTMLElement | null>(null)
const reveal = useInPageReveal()
function pick(value: string) {
  model.value = value
  reveal(root.value)
}
const on = 'bg-brand-navy font-bold text-white dark:bg-brand-aqua dark:text-brand-navy'
const off = 'bg-foreground/[0.07] hover:bg-foreground/[0.12]'
</script>

<template>
  <div
    ref="root"
    class="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
    role="group"
    :aria-label="label"
  >
    <button
      type="button"
      class="ios-press shrink-0 snap-start rounded-full px-4 py-2 text-sm font-bold"
      :class="!model ? on : off"
      :aria-pressed="!model"
      @click="pick('')"
    >
      {{ allLabel ?? 'All' }}
    </button>
    <button
      v-for="chip in options"
      :key="chip.value"
      type="button"
      class="ios-press inline-flex shrink-0 snap-start items-center gap-2 rounded-full px-4 py-2 text-sm"
      :class="model === chip.value ? on : off"
      :aria-pressed="model === chip.value"
      @click="pick(model === chip.value ? '' : chip.value)"
    >
      <span v-if="chip.color" class="size-2.5 rounded-full" :style="{ background: chip.color }" aria-hidden="true" />
      {{ chip.label }}
      <span v-if="chip.count !== undefined" class="opacity-70">{{ chip.count }}</span>
    </button>
  </div>
</template>
