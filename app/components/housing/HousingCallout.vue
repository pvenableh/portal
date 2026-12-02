<script setup lang="ts">
/**
 * The Housing callout for the home page, the same banner the ST8 website shows. Its words and image are edited once, in
 * the ST8 Directus (Site Pages > Housing > Home Page Banner), and it links to the housing program page on the ST8
 * website, in a new tab. Renders nothing when the banner is off or unavailable.
 *
 *   <HousingCallout />
 */
import type { HousingCallout } from '#shared/housing'

const { data: callout } = await useFetch<HousingCallout | null>('/api/housing-callout', { default: () => null })
</script>

<template>
  <section v-if="callout" class="px-4 py-8 md:px-8 md:py-12" aria-labelledby="housing-callout-title">
    <a
      :href="callout.href"
      target="_blank"
      rel="noopener"
      class="ios-press group relative isolate mx-auto flex min-h-60 max-w-6xl items-end overflow-hidden rounded-[var(--radius-panel)] bg-brand-navy bg-cover bg-center p-6 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:min-h-72 md:p-10"
      :style="callout.imageUrl ? { backgroundImage: `url(${callout.imageUrl})` } : undefined"
    >
      <span
        class="absolute inset-0 -z-10 bg-gradient-to-t from-brand-navy/90 via-brand-navy/60 to-brand-navy/30"
        aria-hidden="true"
      />
      <span class="flex max-w-xl flex-col items-start gap-2">
        <span class="eyebrow text-brand-aqua">Housing</span>
        <span id="housing-callout-title" class="text-3xl leading-tight font-light uppercase md:text-5xl">
          {{ callout.title }}
        </span>
        <span v-if="callout.text" class="text-white/90 md:text-lg">{{ callout.text }}</span>
        <span class="mt-2 inline-flex items-center gap-1.5 text-sm font-bold tracking-wide text-brand-aqua uppercase">
          Learn more on southerntier8.org
          <Icon
            name="lucide:arrow-up-right"
            class="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
      </span>
    </a>
  </section>
</template>
