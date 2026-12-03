<script setup lang="ts">
/**
 * ManageItemList: submissions as an inset grouped list, each row opening its edit page. Returned items show the first
 * line of the note.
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
const meta = (item: ManageListItem) =>
  [props.showKind ? KIND_LABEL[item.kind].one : '', manageItemDate(item)].filter(Boolean).join(' · ')
</script>

<template>
  <ul v-if="props.items.length" class="ios-group">
    <li v-for="item in props.items" :key="`${item.kind}:${item.id}`">
      <ManageListRow
        :kind="item.kind"
        :title="item.title"
        :meta="meta(item)"
        :status="item.status"
        :returned="!!item.returnNote"
        :note="item.returnNote"
        :imported="item.imported ? importedMark(item) : null"
        :to="`/manage/items/${item.kind}/${item.id}`"
      />
    </li>
  </ul>
  <div v-else class="ios-group">
    <AppEmpty :title="props.emptyTitle" :description="props.emptyText" icon="inbox"><slot name="empty" /></AppEmpty>
  </div>
</template>
