<script setup lang="ts">
import { SEARCH_KIND_ICON, SEARCH_KIND_NAME, type SearchResult } from '#shared/search'

defineProps<{ result: SearchResult }>()
</script>

<template>
  <span
    class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-brand-navy/5 text-brand-navy"
    aria-hidden="true"
  >
    <Icon :name="SEARCH_KIND_ICON[result.kind]" class="size-5" />
  </span>
  <span class="min-w-0 flex-1">
    <span class="flex items-center gap-2">
      <span class="truncate font-bold">{{ result.title }}</span>
      <Icon
        v-if="result.external"
        name="lucide:square-arrow-out-up-right"
        class="size-4 shrink-0 text-brand-grey"
        aria-label="Opens another site"
      />
    </span>
    <span class="block text-xs tracking-wide text-brand-grey uppercase">
      <span class="sr-only">Type:</span>
      {{ SEARCH_KIND_NAME[result.kind] }}
      <template v-if="result.parent">· {{ result.parent }}</template>
    </span>
    <span v-if="result.summary" class="mt-1 line-clamp-2 block text-sm text-brand-grey-dark">{{ result.summary }}</span>
    <span v-if="result.matched?.length" class="mt-1 block text-xs text-brand-grey">
      Matches “{{ result.matched[0] }}”
    </span>
  </span>
</template>
