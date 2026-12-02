<script setup lang="ts">
/**
 * AppSkeleton: loading placeholders on the shadcn Skeleton. `shape`: line (default, `lines` of them), card, image, avatar.
 *   <AppSkeleton shape="card" />   <AppSkeleton :lines="3" />
 */
import type { HTMLAttributes } from 'vue'
import { Skeleton } from '~/components/ui/skeleton'
import { cn } from '~/utils/cn'

const props = withDefaults(
  defineProps<{ shape?: 'line' | 'card' | 'image' | 'avatar'; lines?: number; class?: HTMLAttributes['class'] }>(),
  { shape: 'line', lines: 1, class: undefined },
)
</script>

<template>
  <div v-if="props.shape === 'card'" :class="cn('card-surface space-y-3 p-5', props.class)" aria-busy="true">
    <Skeleton class="aspect-video w-full rounded-[var(--radius-control)] bg-foreground/10" />
    <Skeleton class="h-4 w-2/3 bg-foreground/10" />
    <Skeleton class="h-3 w-full bg-foreground/10" />
    <Skeleton class="h-3 w-5/6 bg-foreground/10" />
  </div>
  <Skeleton v-else-if="props.shape === 'image'" :class="cn('aspect-video w-full rounded-[var(--radius-control)] bg-foreground/10', props.class)" />
  <Skeleton v-else-if="props.shape === 'avatar'" :class="cn('size-10 rounded-full bg-foreground/10', props.class)" />
  <div v-else :class="cn('space-y-2', props.class)" aria-busy="true">
    <Skeleton
      v-for="n in props.lines"
      :key="n"
      class="h-3 bg-foreground/10"
      :class="n === props.lines && props.lines > 1 ? 'w-2/3' : 'w-full'"
    />
  </div>
</template>
