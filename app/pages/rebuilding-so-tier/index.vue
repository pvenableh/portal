<script setup lang="ts">
import type { PodcastFeed } from '#shared/podcast'
import type { RebuildingContent } from '#shared/rebuilding'
import { REBUILDING_FALLBACK } from '#shared/rebuilding'

const empty: RebuildingContent = { ...REBUILDING_FALLBACK, investments: { count: 0, examples: [] } }
const { data: content } = await useFetch<RebuildingContent>('/api/rebuilding', { default: () => empty })
const { data: feed } = await useFetch<PodcastFeed>('/api/podcast', {
  default: () => ({ shows: [], episodes: [], sources: { portal: 'off', st8: 'off' } }) as PodcastFeed,
})

const latest = computed(() => feed.value.episodes.slice(0, 3))
const c = computed(() => content.value)

// The site-wide title template is a fixed string; these pages put their own name first.
useHead({ titleTemplate: '%s | So-Tier' })
useSeoMeta({
  title: 'Rebuilding So-Tier',
  description: c.value.hero.caption,
  ogTitle: 'Rebuilding So-Tier',
  ogDescription: c.value.hero.caption,
  ogType: 'website',
  ogUrl: `${useRequestURL().origin}/rebuilding-so-tier`,
})
</script>

<template>
  <div class="bg-surface">
    <AppPageHeader eyebrow="The region" :image="c.hero.imageUrl" size="lg">
      <template #title>
        Rebuilding
        <span class="text-brand-aqua">So-Tier</span>
      </template>
      {{ c.hero.caption }}
      <template #actions>
        <AppButton variant="brand" to="#podcast">Listen to the podcast</AppButton>
        <AppButton variant="glass" to="#housing">Housing and infrastructure</AppButton>
      </template>
    </AppPageHeader>
    <p v-if="c.hero.placeholder" class="mx-auto max-w-5xl px-5 pt-4 text-xs text-ink-muted md:px-8">
      The introduction above is draft copy. Staff will replace it.
    </p>

    <RebuildingSection id="story" eyebrow="The story" :block="c.story" icon="book-open" />

    <RebuildingSection id="podcast" eyebrow="Podcast" :block="c.podcast" icon="mic">
      <ul v-if="latest.length" class="grid gap-4 md:grid-cols-2">
        <li v-for="episode in latest" :key="episode.id"><PodcastEpisodeCard :episode="episode" /></li>
      </ul>
      <AppEmpty
        v-else
        icon="mic"
        title="Episodes are on their way"
        description="The first episodes will be listed here as soon as they are published."
      />
      <div class="mt-6"><PodcastSubmitCta /></div>
      <template #actions>
        <AppButton v-if="feed.episodes.length" variant="default" to="/rebuilding-so-tier/podcast">
          All {{ feed.episodes.length }} episode{{ feed.episodes.length === 1 ? '' : 's' }}
        </AppButton>
      </template>
    </RebuildingSection>

    <RebuildingSection id="housing" eyebrow="Housing" :block="c.housing" icon="house">
      <template #actions>
        <AppButton variant="default" to="/partners">Find a housing partner</AppButton>
        <AppButton variant="outline" to="/development-opportunities">See opportunities</AppButton>
      </template>
    </RebuildingSection>

    <RebuildingSection id="infrastructure" eyebrow="Infrastructure" :block="c.infrastructure" icon="landmark">
      <div v-if="c.investments.count" class="card-surface p-5">
        <p class="text-sm text-ink-muted">
          <strong class="text-ink">{{ c.investments.count }}</strong>
          infrastructure investments are listed on the Public Investments page. A few of them:
        </p>
        <ul class="mt-3 divide-y divide-[var(--glass-border)]">
          <li
            v-for="p in c.investments.examples"
            :key="p.id"
            class="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5"
          >
            <span class="font-bold text-ink">{{ p.name }}</span>
            <span class="text-sm text-ink-muted">{{ [p.sponsor, p.yearAwarded].filter(Boolean).join(' · ') }}</span>
          </li>
        </ul>
      </div>
      <template #actions>
        <AppButton variant="default" to="/public-investments">See public investments</AppButton>
        <AppButton variant="outline" to="/development-opportunities">See opportunities</AppButton>
      </template>
    </RebuildingSection>

    <AppNextStep
      title="Be part of the story"
      description="Listen to the people rebuilding the region, find a partner who can help, or share your own episode."
      :actions="[
        { label: 'Listen', to: '/rebuilding-so-tier/podcast' },
        { label: 'Find a partner', to: '/partners', variant: 'outline' },
      ]"
    />
  </div>
</template>
