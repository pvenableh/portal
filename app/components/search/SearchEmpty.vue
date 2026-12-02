<script setup lang="ts">
import type { ServiceSummary } from '#shared/search'

// "Nothing found": says so, offers other ways in. The service links are the same ones the partner finder uses.
defineProps<{ query: string }>()
const { data: services } = useFetch<ServiceSummary[]>('/api/services', { default: () => [], key: 'search-services' })
</script>

<template>
  <div class="px-3 py-6">
    <p class="text-lg font-bold text-ink">Nothing matched “{{ query }}”.</p>
    <p class="mt-1 text-sm text-ink-muted">
      Try fewer or different words, or say what you need, like “I need help finding a site for my business”.
    </p>
    <div v-if="services?.length" class="mt-5">
      <h3 class="mb-2 text-xs font-bold tracking-widest text-ink-muted uppercase">Or start from what you need</h3>
      <ul class="flex flex-wrap gap-2">
        <li v-for="service in services.slice(0, 8)" :key="service.id">
          <NuxtLink
            :to="`/partners?need=${service.slug}`"
            class="inline-block rounded-full border border-border bg-surface-raised px-4 py-2 text-sm text-ink no-underline hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {{ service.name }}
          </NuxtLink>
        </li>
      </ul>
    </div>
    <p class="mt-5 text-sm">
      <NuxtLink to="/partners" class="font-bold text-ink underline">Browse all partners</NuxtLink>
    </p>
  </div>
</template>
