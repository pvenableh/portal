<script setup lang="ts">
/**
 * ManageStatus: a submission's status as a small pill. `returned` marks a draft that staff sent back with a note.
 *   <ManageStatus status="in_review" />   <ManageStatus status="draft" returned />
 */
import { STATUS_LABEL, type ItemStatus } from '#shared/utils/manage'

const props = defineProps<{ status: ItemStatus | string; returned?: boolean }>()
const tone: Record<string, string> = {
  draft: 'bg-foreground/[0.07] text-ink-muted',
  returned: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  in_review: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  published: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  archived: 'bg-foreground/[0.05] text-ink-muted line-through',
  deleted: 'bg-foreground/[0.05] text-ink-muted line-through',
}
const key = computed(() => (props.returned && props.status === 'draft' ? 'returned' : props.status))
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide whitespace-nowrap"
    :class="tone[key] ?? tone.draft"
  >
    {{ key === 'returned' ? 'Returned' : (STATUS_LABEL[props.status as ItemStatus] ?? props.status) }}
  </span>
</template>
