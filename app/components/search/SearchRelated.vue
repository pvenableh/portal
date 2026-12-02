<script setup lang="ts">
import type { SearchResult } from '#shared/search'

// "Related" for the foot of a content page: the other rows that score best for this page's own words. Loaded on the
// client after the page, so it never holds the page up; nothing shows when there is nothing to show.
const props = defineProps<{ url: string }>()
const { data } = useFetch<SearchResult[]>('/api/search/related', {
  query: { url: computed(() => props.url) },
  default: () => [],
  server: false,
  key: computed(() => `related:${props.url}`),
})
const heading = useId()
</script>

<template>
  <section v-if="data?.length" :aria-labelledby="heading" class="mx-auto w-full max-w-3xl px-4 py-12 md:px-8">
    <h2 :id="heading" class="mb-3 text-center text-xs tracking-widest text-brand-navy/60 uppercase">Related</h2>
    <ul>
      <li v-for="result in data" :key="result.url + result.title">
        <SearchResultItem :result="result" />
      </li>
    </ul>
  </section>
</template>
