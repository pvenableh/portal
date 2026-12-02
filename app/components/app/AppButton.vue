<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { Button } from '~/components/ui/button'
import { cn } from '~/utils/cn'

// The portal's pill button: the shadcn outline Button with the brand look, optionally rendered as a link.
const props = withDefaults(
  defineProps<{
    to?: string
    external?: boolean
    variant?: 'default' | 'outline' | 'secondary' | 'ghost'
    size?: 'xs' | 'sm' | 'default' | 'lg'
    class?: HTMLAttributes['class']
  }>(),
  { to: undefined, external: false, variant: 'outline', size: 'sm', class: undefined },
)
</script>

<template>
  <Button
    :variant="props.variant"
    :size="props.size"
    :as-child="!!props.to"
    :class="cn('rounded-full font-bold tracking-wide uppercase', props.class)"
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
