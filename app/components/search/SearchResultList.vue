<script setup lang="ts">
import type { SearchGroup, SearchResult } from '#shared/search'

// Results grouped by type. Each group is a labelled list, so a screen reader announces "Services, list, 3 items".
defineProps<{ groups: SearchGroup[] }>()
defineEmits<{ choose: [result: SearchResult] }>()
const base = useId()
</script>

<template>
  <div class="space-y-5">
    <section v-for="group in groups" :key="group.kind" :aria-labelledby="`${base}-${group.kind}`">
      <h3 :id="`${base}-${group.kind}`" class="mb-1 px-3 text-xs font-bold tracking-widest text-brand-grey uppercase">
        {{ group.label }}
      </h3>
      <ul>
        <li v-for="result in group.results" :key="`${result.kind}${result.url}${result.title}`">
          <SearchResultItem :result="result" @choose="$emit('choose', $event)" />
        </li>
      </ul>
    </section>
  </div>
</template>
