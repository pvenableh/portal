<script setup lang="ts">
/**
 * ManageItemList: submissions as an inset grouped list, each row opening its edit page. Returned items show the note.
 *   <ManageItemList :items="items" empty-title="Nothing yet" />
 * Slot: empty (replaces the default empty state's action).
 */
import { KIND_LABEL } from '#shared/utils/manage'
import type { ManageListItem } from '#shared/types/manage'

const props = withDefaults(
  defineProps<{ items: ManageListItem[]; emptyTitle?: string; emptyText?: string; showKind?: boolean }>(),
  {
    emptyTitle: 'Nothing here yet',
    emptyText: undefined,
    showKind: true,
  },
)
const when = (item: ManageListItem) => {
  const at = item.date ?? item.updatedAt
  if (!at) return ''
  const d = new Date(item.date ? `${item.date}T12:00:00` : at)
  return (
    (item.date ? '' : 'Updated ') + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  )
}
</script>

<template>
  <ul v-if="props.items.length" class="ios-group divide-y divide-border overflow-hidden">
    <li v-for="item in props.items" :key="`${item.kind}:${item.id}`">
      <NuxtLink
        :to="`/manage/items/${item.kind}/${item.id}`"
        class="ios-press flex items-center gap-3 px-4 py-3.5 hover:bg-foreground/[0.03]"
      >
        <span
          class="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/[0.06] text-ink-muted"
          aria-hidden="true"
        >
          <Icon :name="`lucide:${KIND_LABEL[item.kind].icon}`" class="size-5" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="truncate font-regular">{{ item.title }}</span>
          <span class="truncate text-sm text-ink-muted">
            <template v-if="props.showKind">{{ KIND_LABEL[item.kind].one }} ·</template>
            {{ when(item) }}
          </span>
          <span v-if="item.returnNote" class="mt-1 line-clamp-2 text-sm text-amber-700 dark:text-amber-300">
            <Icon name="lucide:message-square-warning" class="mr-1 inline size-4 align-[-3px]" />
            {{ item.returnNote }}
          </span>
        </span>
        <ManageStatus :status="item.status" />
        <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      </NuxtLink>
    </li>
  </ul>
  <div v-else class="ios-group">
    <AppEmpty :title="props.emptyTitle" :description="props.emptyText" icon="inbox"><slot name="empty" /></AppEmpty>
  </div>
</template>
