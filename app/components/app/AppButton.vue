<script setup lang="ts">
/**
 * AppButton: the portal's pill button, the shadcn Button with the brand look and press feedback.
 *
 *   <AppButton>Outline pill</AppButton>
 *   <AppButton variant="brand" to="/partners">Find a partner</AppButton>     link (NuxtLink), cyan fill
 *   <AppButton variant="glass" size="icon" aria-label="Search"><Icon name="lucide:search" /></AppButton>
 *   <AppButton to="https://…" external>Opens in a new tab</AppButton>
 *
 * Variants: default (navy), brand (cyan), outline, secondary, ghost, glass (floating controls over content only).
 * Sizes: xs, sm (default), default, lg, icon, icon-sm.
 */
import type { HTMLAttributes } from 'vue'
import { Button } from '~/components/ui/button'
import { cn } from '~/utils/cn'

type Variant = 'default' | 'brand' | 'outline' | 'secondary' | 'ghost' | 'glass'

const props = withDefaults(
  defineProps<{
    to?: string
    external?: boolean
    variant?: Variant
    size?: 'xs' | 'sm' | 'default' | 'lg' | 'icon' | 'icon-sm'
    /** Square off the pill (icon buttons, list actions). */
    flat?: boolean
    class?: HTMLAttributes['class']
  }>(),
  { to: undefined, external: false, variant: 'outline', size: 'sm', flat: false, class: undefined },
)

const base = computed(() => (props.variant === 'brand' ? 'default' : props.variant === 'glass' ? 'ghost' : props.variant))
const extra = computed(
  () =>
    ({
      brand: 'bg-brand-aqua text-brand-navy hover:bg-brand-aqua/85',
      glass: 'glass-surface text-foreground hover:bg-glass-strong',
    })[props.variant as string],
)
</script>

<template>
  <Button
    v-haptic
    :variant="base"
    :size="props.size"
    :as-child="!!props.to"
    :class="cn('ios-press font-bold tracking-wide uppercase', props.flat ? '' : 'rounded-full', extra, props.class)"
  >
    <a v-if="props.to && props.external" :href="props.to" target="_blank" rel="noopener">
      <slot />
    </a>
    <NuxtLink v-else-if="props.to" :to="props.to">
      <slot />
    </NuxtLink>
    <slot v-else />
  </Button>
</template>
