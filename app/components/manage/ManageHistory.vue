<script setup lang="ts">
/**
 * ManageHistory: an item's review trail (sent for review, returned with a note, approved…), newest first.
 *   <ManageHistory :entries="item.history" />
 * The latest return note is called out above the list. `by` appears only on staff screens.
 */
import type { ManageReviewEntry } from '#shared/types/manage'

const props = defineProps<{
  entries: (ManageReviewEntry & { by?: string | null })[]
  highlightReturn?: boolean
  /** Override an action's label, e.g. { submitted: 'Edited' } for profile changes. */
  labels?: Partial<Record<ManageReviewEntry['action'], string>>
}>()
const LABEL: Record<ManageReviewEntry['action'], string> = {
  submitted: 'Sent for review',
  approved: 'Approved and published',
  returned: 'Returned with a note',
  unpublished: 'Taken off the site',
  archived: 'Withdrawn',
}
const latestReturn = computed(() =>
  props.highlightReturn && props.entries[0]?.action === 'returned' ? props.entries[0] : null,
)
const when = (at: string | null) =>
  at ? new Date(at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : ''
</script>

<template>
  <div class="flex flex-col gap-4">
    <div
      v-if="latestReturn"
      class="rounded-[var(--radius-card)] border border-amber-500/30 bg-amber-500/10 p-4"
      role="status"
    >
      <p class="eyebrow mb-1 text-amber-700 dark:text-amber-300">Returned by SO-TIER staff</p>
      <p class="whitespace-pre-line">{{ latestReturn.note }}</p>
      <p class="mt-2 text-sm text-ink-muted">Make the changes, then send it for review again.</p>
    </div>
    <ol v-if="entries.length" class="flex flex-col gap-3 text-sm">
      <li v-for="(e, i) in entries" :key="i" class="flex gap-3">
        <span
          class="mt-1.5 size-2 shrink-0 rounded-full"
          :class="
            e.action === 'returned' ? 'bg-amber-500' : e.action === 'approved' ? 'bg-emerald-500' : 'bg-foreground/25'
          "
          aria-hidden="true"
        />
        <div class="min-w-0">
          <p>
            <span class="font-regular">{{ props.labels?.[e.action] ?? LABEL[e.action] ?? e.action }}</span>
            <span class="text-ink-muted">· {{ when(e.at) }}</span>
            <span v-if="e.by" class="text-ink-muted">· {{ e.by }}</span>
          </p>
          <p v-if="e.note" class="mt-0.5 whitespace-pre-line text-ink-muted">{{ e.note }}</p>
        </div>
      </li>
    </ol>
    <p v-else class="text-sm text-ink-muted">Nothing yet.</p>
  </div>
</template>
