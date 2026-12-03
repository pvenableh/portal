<script setup lang="ts">
/**
 * AppSegmented: an iOS segmented control with a sliding pill.
 *
 *   <AppSegmented v-model="view" :options="[{ value: 'map', label: 'Map', icon: 'map' }, { value: 'list', label: 'List' }]" />
 *
 * Arrow keys move the selection (role=radiogroup). The pill is transform-only; reduced motion removes the slide. In a
 * /manage page a new choice brings the content it changes back into view if the window has scrolled past it
 * (useInPageReveal).
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

export interface SegmentOption {
  value: string
  label: string
  icon?: string
}

const props = defineProps<{ options: SegmentOption[]; label?: string; class?: HTMLAttributes['class'] }>()
const model = defineModel<string>({ required: true })
const haptic = useHaptic()
const reveal = useInPageReveal()

const activeIndex = computed(() => props.options.findIndex((o) => o.value === model.value))
const { trackEl, setItemRef, thumbStyle } = useSlidingThumb(activeIndex, () => props.options.map((o) => o.label).join())

function select(value: string) {
  if (value === model.value) return
  haptic.selection()
  model.value = value
  reveal(trackEl.value)
}
function onKey(e: KeyboardEvent) {
  const step =
    e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const next = props.options[(activeIndex.value + step + props.options.length) % props.options.length]
  if (next) select(next.value)
}
</script>

<template>
  <div
    ref="trackEl"
    role="radiogroup"
    :aria-label="label"
    :class="cn('relative inline-flex rounded-full bg-foreground/[0.07] p-1', props.class)"
    @keydown="onKey"
  >
    <span
      class="glass-selected-fill pointer-events-none absolute top-1 bottom-1 left-0 rounded-full transition-[transform,width,opacity] duration-[350ms] ease-[var(--ease-ios)] motion-reduce:transition-none"
      :style="thumbStyle"
      aria-hidden="true"
    />
    <button
      v-for="(option, i) in options"
      :key="option.value"
      :ref="setItemRef(i)"
      type="button"
      role="radio"
      :aria-checked="option.value === model"
      :tabindex="option.value === model ? 0 : -1"
      class="relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold tracking-wide whitespace-nowrap transition-colors duration-150"
      :class="option.value === model ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'"
      @click="select(option.value)"
    >
      <Icon v-if="option.icon" :name="`lucide:${option.icon}`" class="size-4" />
      {{ option.label }}
    </button>
  </div>
</template>
