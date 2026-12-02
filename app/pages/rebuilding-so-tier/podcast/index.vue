<script setup lang="ts">
import type { PodcastFeed } from '#shared/podcast'

const { data: feed } = await useFetch<PodcastFeed>('/api/podcast', {
  default: () => ({ shows: [], episodes: [], sources: { portal: 'off', st8: 'off' } }) as PodcastFeed,
})

const description = 'Every Rebuilding So-Tier episode: conversations with the people rebuilding the Southern Tier.'
// The site-wide title template is a fixed string; these pages put their own name first.
useHead({ titleTemplate: '%s | So-Tier' })
useSeoMeta({
  title: 'Rebuilding So-Tier podcast',
  description,
  ogTitle: 'Rebuilding So-Tier podcast',
  ogDescription: description,
  ogUrl: `${useRequestURL().origin}/rebuilding-so-tier/podcast`,
})
</script>

<template>
  <div class="bg-surface">
    <AppPageHeader eyebrow="Rebuilding So-Tier" title="Podcast" size="md">
      Conversations with the people rebuilding the region.
    </AppPageHeader>
    <div class="mx-auto w-full max-w-5xl px-5 py-10 md:px-8 md:py-14">
      <NuxtLink
        to="/rebuilding-so-tier"
        class="mb-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-accent-ink"
      >
        <Icon name="lucide:chevron-left" class="size-4" />
        Rebuilding So-Tier
      </NuxtLink>
      <PodcastList :episodes="feed.episodes" :shows="feed.shows" />
      <div class="mt-10"><PodcastSubmitCta /></div>
    </div>
  </div>
</template>
