<script setup lang="ts">
/**
 * AppCard: a solid content card (never glass). Becomes a link with `to`, and presses like an iOS row when interactive.
 *
 *   <AppCard>…</AppCard>
 *   <AppCard to="/partners/x" padding="lg"><template #media><img …></template>Title</AppCard>
 *
 * Slots: media (edge to edge, above the padding), default. Padding: none | sm | md (default) | lg.
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

const props = withDefaults(
  defineProps<{
    to?: string
    padding?: 'none' | 'sm' | 'md' | 'lg'
    interactive?: boolean
    as?: string
    class?: HTMLAttributes['class']
  }>(),
  { to: undefined, padding: 'md', interactive: false, as: 'div', class: undefined },
)
const pad = { none: '', sm: 'p-3', md: 'p-5', lg: 'p-7' }
const tag = computed(() => (props.to ? resolveComponent('NuxtLink') : props.as))
const live = computed(() => props.interactive || !!props.to)
</script>

<template>
  <component
    :is="tag"
    :to="props.to"
    :class="cn('card-surface block overflow-hidden text-foreground', live && 'ios-press hover:-translate-y-0.5 transition-transform', props.class)"
  >
    <div v-if="$slots.media"><slot name="media" /></div>
    <div :class="pad[props.padding]"><slot /></div>
  </component>
</template>
