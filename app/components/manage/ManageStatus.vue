<script setup lang="ts">
/** ManageStatus: a submission's status as a small pill. <ManageStatus status="in_review" /> */
import { STATUS_LABEL, type ItemStatus } from '#shared/utils/manage'

const props = defineProps<{ status: ItemStatus | string }>()
const tone: Record<string, string> = {
  draft: 'bg-foreground/[0.07] text-ink-muted',
  in_review: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  published: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  archived: 'bg-foreground/[0.05] text-ink-muted line-through',
  deleted: 'bg-foreground/[0.05] text-ink-muted line-through',
}
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide whitespace-nowrap"
    :class="tone[props.status] ?? tone.draft"
  >
    {{ STATUS_LABEL[props.status as ItemStatus] ?? props.status }}
  </span>
</template>
