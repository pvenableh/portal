<script setup lang="ts">
import type { SearchResult } from '#shared/search'

defineProps<{ result: SearchResult }>()
defineEmits<{ choose: [result: SearchResult] }>()
</script>

<template>
  <a
    v-if="result.external"
    :href="result.url"
    target="_blank"
    rel="noopener"
    data-search-result
    class="search-item"
    @click="$emit('choose', result)"
  >
    <SearchResultBody :result="result" />
  </a>
  <NuxtLink v-else :to="result.url" data-search-result class="search-item" @click="$emit('choose', result)">
    <SearchResultBody :result="result" />
  </NuxtLink>
</template>

<style scoped>
@reference "~/assets/css/main.css";

.search-item {
  @apply flex items-start gap-3 rounded-xl px-3 py-3 text-ink no-underline;
  @apply focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none;
  @apply hover:bg-foreground/[0.06] focus-visible:bg-foreground/[0.06];
}
</style>
