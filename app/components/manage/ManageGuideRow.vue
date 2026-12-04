<script setup lang="ts">
/**
 * ManageGuideRow: one guide as a row of an `ios-group` list (Help's index, a guide's Related rows): title, summary and
 * reading time. At least 44px tall.
 *   <ul class="ios-group"><li><ManageGuideRow :guide="g" :to="`/manage/help/${g.slug}`" /></li></ul>
 */
import type { Guide } from '#shared/guides'

defineProps<{ guide: Guide; to: string }>()
</script>

<template>
  <NuxtLink :to="to" class="ios-press flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-foreground/[0.03]">
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="font-regular">{{ guide.title }}</span>
      <span class="text-sm text-ink-muted">{{ guide.summary }}</span>
    </span>
    <span class="shrink-0 text-xs text-ink-muted tabular-nums">{{ guide.minutes }} min</span>
    <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
  </NuxtLink>
</template>
