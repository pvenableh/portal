<script setup lang="ts">
/**
 * ManageItemList: submissions as an inset grouped list, each row opening its edit page. Returned items show the first
 * line of the note.
 *   <ManageItemList :items="items" empty-title="Nothing yet" />
 * Slot: empty (replaces the default empty state's action). `guide`: the guide the empty state links to (shown only
 * when the person may read it).
 */
import { KIND_LABEL } from '#shared/utils/manage'
import type { ManageListItem } from '#shared/types/manage'
import type { GuideSlug } from '#shared/guides'

const props = withDefaults(
  defineProps<{
    items: ManageListItem[]
    emptyTitle?: string
    emptyText?: string
    showKind?: boolean
    guide?: GuideSlug
  }>(),
  {
    emptyTitle: 'Nothing here yet',
    emptyText: undefined,
    showKind: true,
    guide: undefined,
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
    <AppEmpty :title="props.emptyTitle" :description="props.emptyText" icon="inbox">
      <div class="flex flex-col items-center gap-1">
        <slot name="empty" />
        <ManageEmptyGuide v-if="props.guide" :slug="props.guide" />
      </div>
    </AppEmpty>
  </div>
</template>
