<script setup lang="ts">
import type { Asset } from '#shared/directus/rows'
import type { PromotionsResponse } from '#shared/promotions'

useHead({ title: 'Discover the Southern Tier' })
useSeoMeta({
  description: 'Find parks, museums, breweries, trails, campuses and more across the eight Southern Tier counties.',
})

const assetUrl = useAssetUrl()
const [{ data: assets }, { data: promotions }] = await Promise.all([
  useFetch<Asset[]>('/api/assets', { default: () => [] }),
  useFetch<PromotionsResponse>('/api/promotions', { default: () => ({ featured: [], spotlight: [] }) }),
])

const universities = computed(() =>
  assets.value.filter((item) => item.category === 'University / College').sort((a, b) => a.name.localeCompare(b.name)),
)
const zenImage = assetUrl('9cc0f31c-22d5-4d86-b10e-9f697ad4ccb1', 'large')
</script>

<template>
  <div class="flex flex-col">
    <BlocksPageHero path="discover-southern-tier" question="What is there to see and do across the Southern Tier?" />

    <DiscoverExplorer :assets="assets" />

    <PromotionsBand :promotions="promotions" />

    <section
      class="relative isolate my-8 flex min-h-[26rem] flex-col items-center justify-center overflow-hidden bg-brand-navy bg-cover bg-center px-6 py-20 text-center text-white md:bg-fixed"
      :style="{ backgroundImage: `url(${zenImage})` }"
    >
      <div class="absolute inset-0 -z-10 bg-brand-navy/60" aria-hidden="true" />
      <p class="eyebrow text-brand-aqua">Slow down</p>
      <h2 class="mt-2 font-light text-4xl uppercase md:text-6xl">Find your Zen</h2>
      <p class="mt-4 max-w-xl text-lg text-white/90">
        The Southern Tier has over 150 waterfalls and 6,000 square miles of state lands and forests.
      </p>
      <AppButton
        :to="`/discover-southern-tier?category=${encodeURIComponent('Parks / Campgrounds / Trails')}#explore-heading`"
        variant="brand"
        size="lg"
        class="mt-6"
      >
        <Icon name="lucide:trees" />
        See parks and trails
      </AppButton>
    </section>

    <section
      v-if="universities.length"
      class="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 md:py-16"
      aria-labelledby="campus-heading"
    >
      <p class="eyebrow text-accent-ink">Academic and higher education</p>
      <h2 id="campus-heading" class="font-regular text-2xl md:text-4xl">Elevate your mind</h2>
      <p class="mt-2 text-ink-muted">Southern Tier universities and colleges.</p>
      <ul class="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <li v-for="item in universities" :key="item.id" class="card-surface flex flex-col overflow-hidden">
          <div class="grid aspect-square place-items-center bg-surface-sunken">
            <img
              v-if="item.image"
              :src="assetUrl(item.image, 'medium')"
              :alt="item.name"
              loading="lazy"
              class="size-full object-cover"
            />
            <Icon v-else name="lucide:university" class="size-8 text-ink-muted" />
          </div>
          <p class="p-3 text-center text-sm leading-tight font-bold uppercase">{{ item.name }}</p>
        </li>
      </ul>
    </section>

    <AppNextStep
      title="Found a place you like? See what is happening there."
      description="Browse upcoming events across the eight counties, or find the organization that can help you move or grow here."
      :actions="[
        { label: 'See upcoming events', to: '/events' },
        { label: 'Find a partner', to: '/partners', variant: 'outline' },
      ]"
    />
  </div>
</template>
