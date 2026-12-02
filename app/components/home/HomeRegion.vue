<script setup lang="ts">
import type { HomeStats } from '#shared/home'

/**
 * HomeRegion: "the region in numbers" with live counts from Directus (GET /api/home/stats), each a link to the page that
 * lists the thing counted. A count that could not be read is left out rather than shown as zero or made up.
 */
const { data: stats } = await useFetch<HomeStats>('/api/home/stats', { default: () => ({}) as HomeStats })
const assetUrl = useAssetUrl()

interface Card {
  key: string
  title: string
  value: number | null | undefined
  suffix: string
  to: string
  image: string
}
const cards = computed<Card[]>(() => {
  const s = stats.value
  return [
    {
      key: 'events',
      title: 'Events',
      value: s.upcomingEvents,
      suffix: 'coming up',
      to: '/events',
      image: '8578cbf0-1766-4a91-a4f7-099d379db6dd',
    },
    {
      key: 'assets',
      title: 'Regional assets',
      value: s.regionalAssets,
      suffix: 'to discover',
      to: '/discover-southern-tier',
      image: '902b2028-8e01-475a-8655-b6acf3dd8a2f',
    },
    {
      key: 'partners',
      title: 'Partners',
      value: s.partners,
      suffix: 'here to help',
      to: '/partners',
      image: 'c05d245e-318b-4c7b-a206-aeebd453a6d4',
    },
    {
      key: 'parks',
      title: 'Nature',
      value: s.parks,
      suffix: 'parks, campgrounds and trails',
      to: '/discover-southern-tier',
      image: 'c2687378-a3d4-43aa-89a9-ae690d7d582a',
    },
    {
      key: 'taste',
      title: 'Taste',
      value: s.craftBeverages,
      suffix: 'craft beverage makers',
      to: '/discover-southern-tier',
      image: 'b6d225ea-251d-4b18-a529-098e687cb44b',
    },
    {
      key: 'opps',
      title: 'Opportunities',
      value: s.opportunities,
      suffix: 'sites ready for development',
      to: '/development-opportunities',
      image: 'bb182323-6241-4340-bbd6-cccb8442f0bd',
    },
  ].filter((c) => typeof c.value === 'number' && c.value > 0)
})
const heading = useId()
const fmt = (n: number | null | undefined) => (n ?? 0).toLocaleString('en-US')
</script>

<template>
  <section v-if="cards.length" :aria-labelledby="heading" class="mx-auto w-full max-w-6xl px-4 md:px-8">
    <p class="eyebrow text-accent-ink">Be in the center of growth</p>
    <h2 :id="heading" class="mt-2 mb-6 font-regular text-2xl leading-tight md:text-4xl">The region in numbers</h2>
    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
      <li v-for="card in cards" :key="card.key" class="flex">
        <NuxtLink
          :to="card.to"
          class="group ios-press relative isolate flex min-h-40 w-full flex-col justify-end overflow-hidden rounded-[var(--radius-card)] bg-brand-navy bg-cover bg-center p-5 text-white focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
          :style="{ backgroundImage: `url(${assetUrl(card.image, 'medium')})` }"
        >
          <span
            class="absolute inset-0 -z-10 bg-gradient-to-t from-brand-navy/90 via-brand-navy/55 to-brand-navy/30"
            aria-hidden="true"
          />
          <span class="eyebrow text-brand-aqua">{{ card.title }}</span>
          <span class="mt-1 text-4xl leading-none font-bold tabular-nums">{{ fmt(card.value) }}</span>
          <span class="mt-1 text-sm text-white/85">{{ card.suffix }}</span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
