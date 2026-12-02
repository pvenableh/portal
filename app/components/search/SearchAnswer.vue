<script setup lang="ts">
import type { AskSource } from '#shared/search'

// The optional Ask SO-TIER answer. Renders nothing unless there is an answer or one is on its way, so with Ask off the
// results look exactly as they would without it. The text is plain text (never v-html).
defineProps<{ answer: string; covered: boolean; sources: AskSource[]; loading: boolean }>()
defineEmits<{ choose: [source: AskSource] }>()
</script>

<template>
  <div aria-live="polite" aria-atomic="true">
    <p v-if="loading" class="px-3 py-2 text-sm text-brand-grey">
      <Icon
        name="lucide:loader-circle"
        class="mr-1 inline size-4 animate-spin align-text-bottom motion-reduce:animate-none"
        aria-hidden="true"
      />
      Looking for a short answer…
    </p>
    <section
      v-else-if="answer"
      class="rounded-2xl border border-brand-grey-light bg-brand-navy/[0.03] p-4"
      aria-label="Ask SO-TIER answer"
    >
      <p class="mb-2 flex items-center gap-2 text-xs font-bold tracking-widest text-brand-grey uppercase">
        <Icon name="lucide:sparkles" class="size-4" aria-hidden="true" />
        Ask SO-TIER
      </p>
      <p class="text-base text-brand-navy">{{ answer }}</p>
      <ul v-if="covered && sources.length" class="mt-3 flex flex-wrap gap-2">
        <li v-for="source in sources" :key="source.url + source.title">
          <a
            :href="source.url"
            :target="source.external ? '_blank' : undefined"
            :rel="source.external ? 'noopener' : undefined"
            class="inline-flex items-center gap-1 rounded-full border border-brand-grey-light bg-white px-3 py-1 text-sm text-brand-navy hover:border-brand-navy focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            @click="$emit('choose', source)"
          >
            <Icon name="lucide:link" class="size-3.5" aria-hidden="true" />
            {{ source.title }}
          </a>
        </li>
      </ul>
      <p class="mt-3 text-xs text-brand-grey">
        Written by AI from this site’s own pages. Check the linked pages for details.
      </p>
    </section>
  </div>
</template>
