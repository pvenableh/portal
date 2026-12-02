<script setup lang="ts">
/** One episode in a list: cover (or a mic), show/date/length, title and a two-line summary. The whole card is the link. */
import type { PodcastEpisode } from '#shared/podcast'
import { episodePath, formatEpisodeDate, formatLength } from '#shared/podcast'

defineProps<{ episode: PodcastEpisode }>()
</script>

<template>
  <AppCard :to="episodePath(episode.slug)" padding="none" as="article">
    <div class="flex items-stretch gap-4 p-4">
      <div class="relative size-24 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-brand-navy md:size-28">
        <img v-if="episode.imageUrl" :src="episode.imageUrl" alt="" loading="lazy" class="size-full object-cover" />
        <span v-else class="grid size-full place-items-center text-brand-aqua" aria-hidden="true">
          <Icon name="lucide:mic" class="size-8" />
        </span>
      </div>
      <div class="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <p class="eyebrow text-accent-ink flex flex-wrap gap-x-2">
          <span v-if="episode.episodeNumber">Episode {{ episode.episodeNumber }}</span>
          <time v-if="episode.publishedOn" :datetime="episode.publishedOn">
            {{ formatEpisodeDate(episode.publishedOn) }}
          </time>
          <span v-if="episode.durationSeconds">{{ formatLength(episode.durationSeconds) }}</span>
        </p>
        <h3 class="text-lg leading-snug font-bold text-ink">{{ episode.title }}</h3>
        <p v-if="episode.summary" class="line-clamp-2 text-sm text-ink-muted">{{ episode.summary }}</p>
        <p
          v-if="episode.partner || (episode.show && episode.source === 'portal')"
          class="truncate text-xs text-ink-muted"
        >
          <template v-if="episode.show && episode.source === 'portal'">{{ episode.show.title }}</template>
          <template v-if="episode.partner && episode.show && episode.source === 'portal'">·</template>
          <template v-if="episode.partner">From {{ episode.partner.name }}</template>
        </p>
      </div>
    </div>
  </AppCard>
</template>
