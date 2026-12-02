<script setup lang="ts">
import { DEFAULT_TILES, tileIcon, type HomeTile } from '#shared/home'
import type { JourneySummary } from '#shared/search'

/**
 * HomeTiles: "What brings you here?" The question tiles come from the `journeys` collection (staff edit them in
 * Directus); until there are published ones, the built-in set from shared/home/index.ts stands in. One tile can be
 * marked `emphasis` (the built-in "promote my business" tile) and is drawn as the filled call to action.
 */
const { data: journeys } = await useFetch<JourneySummary[]>('/api/journeys', { default: () => [] })

const tiles = computed<HomeTile[]>(() => {
  const rows = journeys.value ?? []
  if (!rows.length) return DEFAULT_TILES
  return rows.map((j) => ({
    id: j.id,
    question: j.question,
    description: j.description,
    icon: tileIcon(j.icon),
    to: j.destination,
    external: /^https?:\/\//i.test(j.destination),
  }))
})
const heading = useId()
</script>

<template>
  <section :aria-labelledby="heading" class="mx-auto w-full max-w-6xl px-4 md:px-8">
    <p class="eyebrow text-accent-ink">What brings you here?</p>
    <h2 :id="heading" class="mt-2 mb-6 font-regular text-2xl leading-tight md:text-4xl">Pick the question that fits</h2>
    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
      <li v-for="tile in tiles" :key="tile.id" class="flex">
        <component
          :is="tile.external ? 'a' : resolveComponent('NuxtLink')"
          v-bind="tile.external ? { href: tile.to, target: '_blank', rel: 'noopener' } : { to: tile.to }"
          v-haptic
          class="group ios-press relative flex min-h-36 w-full flex-col justify-between gap-6 overflow-hidden p-5 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none md:p-6"
          :class="
            tile.emphasis
              ? 'rounded-[var(--radius-card)] bg-brand-navy text-white shadow-lg ring-1 ring-brand-aqua/40'
              : 'card-surface text-foreground'
          "
        >
          <span
            class="grid size-11 place-items-center rounded-full"
            :class="tile.emphasis ? 'bg-brand-aqua text-brand-navy' : 'bg-foreground/[0.06] text-accent-ink'"
          >
            <Icon :name="`lucide:${tile.icon}`" class="size-6" aria-hidden="true" />
          </span>
          <span class="block">
            <span class="block text-lg leading-snug font-bold">{{ tile.question }}</span>
            <span
              v-if="tile.description"
              class="mt-1 block text-sm"
              :class="tile.emphasis ? 'text-white/80' : 'text-ink-muted'"
            >
              {{ tile.description }}
            </span>
          </span>
          <Icon
            name="lucide:arrow-up-right"
            class="absolute top-5 right-5 size-5 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            :class="tile.emphasis ? 'text-brand-aqua' : 'text-ink-muted'"
            aria-hidden="true"
          />
        </component>
      </li>
    </ul>
  </section>
</template>
