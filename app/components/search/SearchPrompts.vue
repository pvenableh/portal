<script setup lang="ts">
import type { SearchPrompt } from '#shared/search'

// Example questions for the empty field. Choosing one fills the field and searches; it never leaves the page.
defineEmits<{ choose: [text: string] }>()
const { data: prompts } = useFetch<SearchPrompt[]>('/api/search/prompts', { default: () => [], key: 'search-prompts' })
const heading = useId()
</script>

<template>
  <section v-if="prompts?.length" :aria-labelledby="heading">
    <h3 :id="heading" class="mb-2 px-3 text-xs font-bold tracking-widest text-brand-grey uppercase">Try asking</h3>
    <ul class="flex flex-wrap gap-2 px-3">
      <li v-for="prompt in prompts" :key="prompt.text">
        <button
          type="button"
          class="rounded-full border border-brand-grey-light bg-white px-4 py-2 text-left text-sm text-brand-navy hover:border-brand-navy focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          @click="$emit('choose', prompt.text)"
        >
          {{ prompt.text }}
        </button>
      </li>
    </ul>
  </section>
</template>
