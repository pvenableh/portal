<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): copies /manage/review. A segmented control at the top of the page and filter
// chips, both kept in the query string with useQueryParam (history.replaceState, no navigation), over a tall list.
useSeoMeta({ title: 'Lab: Queue', robots: 'noindex, nofollow' })
const view = useQueryParam('view', 'queue')
const kind = useQueryParam('kind')
const kinds = [
  { value: 'event', label: 'Events' },
  { value: 'story', label: 'Stories' },
]
const rows = computed(() => (view.value === 'live' ? 8 : kind.value ? 14 : 30))
</script>

<template>
  <ManagePage data-lab-page="queue">
    <ManageTitle title="Queue" :help="guideLabHelp('review-queue')">
      A control at the top, filters in the address.
    </ManageTitle>
    <AppSegmented
      v-model="view"
      class="mb-5"
      label="Which items"
      :options="[
        { value: 'queue', label: 'Waiting', icon: 'inbox' },
        { value: 'live', label: 'Live', icon: 'globe' },
      ]"
    />
    <div class="flex flex-col gap-3">
      <FiltersChips v-model="kind" :options="kinds" label="Kind" all-label="All kinds" class="[&_button]:min-h-11" />
      <ul class="ios-group divide-y divide-border" data-lab-content>
        <li v-for="n in rows" :key="`${view}-${kind}-${n}`" class="px-4 py-5">{{ view }} {{ kind }} row {{ n }}</li>
      </ul>
    </div>
  </ManagePage>
</template>
