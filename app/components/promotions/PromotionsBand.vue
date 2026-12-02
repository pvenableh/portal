<script setup lang="ts">
/**
 * The "Featured" band on Discover: approved, in-date spots from chambers, small businesses and media partners, then the
 * call to action. With nothing live it is only the call to action (no empty band).
 */
import type { PromotionsResponse } from '#shared/promotions'

const props = defineProps<{ promotions: PromotionsResponse }>()
const any = computed(() => props.promotions.featured.length + props.promotions.spotlight.length > 0)
</script>

<template>
  <section class="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14" aria-labelledby="featured-heading">
    <template v-if="any">
      <p class="eyebrow text-accent-ink">Featured</p>
      <h2 id="featured-heading" class="mb-6 font-regular text-2xl md:text-4xl">Local favorites to visit and support</h2>
      <PromotionsCard v-for="spot in promotions.spotlight" :key="spot.id" :promotion="spot" wide class="mb-5" />
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <PromotionsCard v-for="spot in promotions.featured" :key="spot.id" :promotion="spot" />
        <PromotionsCta />
      </div>
    </template>
    <PromotionsCta v-else wide />
  </section>
</template>
