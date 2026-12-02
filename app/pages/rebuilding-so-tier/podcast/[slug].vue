<script setup lang="ts">
import type { PodcastEpisode } from '#shared/podcast'
import { episodePath, formatEpisodeDate, formatLength } from '#shared/podcast'

const route = useRoute()
const slug = String(route.params.slug)
const { data, error } = await useFetch<{
  episode: PodcastEpisode
  newer: PodcastEpisode | null
  older: PodcastEpisode | null
}>(`/api/podcast/${encodeURIComponent(slug)}`)
if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Episode not found', fatal: true })
}

const episode = computed(() => data.value!.episode)
const origin = useRequestURL().origin
const url = computed(() => `${origin}${episodePath(episode.value.slug)}`)
const description = computed(
  () => episode.value.summary?.slice(0, 200) ?? `Listen to ${episode.value.title} on the Rebuilding So-Tier podcast.`,
)

useSeoMeta({
  title: () => episode.value.title,
  description: () => description.value,
  ogTitle: () => episode.value.title,
  ogDescription: () => description.value,
  ogType: 'article',
  ogUrl: () => url.value,
  ogImage: () => episode.value.imageUrl,
  twitterCard: () => (episode.value.imageUrl ? 'summary_large_image' : 'summary'),
})
useHead({
  titleTemplate: '%s | So-Tier',
  link: [{ rel: 'canonical', href: () => url.value }],
  meta: [
    {
      property: 'og:audio',
      content: () => (episode.value.audioUrl ? new URL(episode.value.audioUrl, origin).href : ''),
    },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: () =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'PodcastEpisode',
          name: episode.value.title,
          description: description.value,
          url: url.value,
          datePublished: episode.value.publishedOn ?? undefined,
          episodeNumber: episode.value.episodeNumber ?? undefined,
          partOfSeries: {
            '@type': 'PodcastSeries',
            name: episode.value.show?.title ?? 'Rebuilding So-Tier',
            url: `${origin}/rebuilding-so-tier/podcast`,
          },
          associatedMedia: episode.value.audioUrl
            ? {
                '@type': 'MediaObject',
                contentUrl: new URL(episode.value.audioUrl, origin).href,
                encodingFormat: episode.value.audioType ?? 'audio/mpeg',
              }
            : { '@type': 'MediaObject', embedUrl: episode.value.embedUrl },
        }).replace(/</g, '\\u003c'),
    },
  ],
})
</script>

<template>
  <div class="bg-surface pt-[calc(var(--header-h)+var(--safe-top)+1rem)] pb-28 md:pb-16">
    <article class="mx-auto w-full max-w-3xl px-5 md:px-8">
      <NuxtLink
        to="/rebuilding-so-tier/podcast"
        class="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-accent-ink"
      >
        <Icon name="lucide:chevron-left" class="size-4" />
        All episodes
      </NuxtLink>

      <p class="eyebrow text-accent-ink flex flex-wrap gap-x-2">
        <span>{{ episode.show?.title ?? 'Rebuilding So-Tier' }}</span>
        <span v-if="episode.episodeNumber">Episode {{ episode.episodeNumber }}</span>
      </p>
      <h1 class="mt-2 text-3xl leading-tight font-light text-ink md:text-5xl">{{ episode.title }}</h1>
      <p class="mt-3 flex flex-wrap gap-x-3 text-sm text-ink-muted">
        <time v-if="episode.publishedOn" :datetime="episode.publishedOn">
          {{ formatEpisodeDate(episode.publishedOn) }}
        </time>
        <span v-if="episode.durationSeconds">{{ formatLength(episode.durationSeconds) }}</span>
      </p>
      <p v-if="episode.partner" class="mt-2 text-sm text-ink-muted">
        Shared by
        <NuxtLink
          v-if="episode.partner.slug"
          :to="`/partners/${episode.partner.slug}`"
          class="font-bold text-accent-ink underline"
        >
          {{ episode.partner.name }}
        </NuxtLink>
        <strong v-else class="text-ink">{{ episode.partner.name }}</strong>
      </p>

      <div class="mt-6">
        <PodcastPlayer v-if="episode.audioUrl" :episode="episode" />
        <PodcastEmbed
          v-else
          :embed="episode.embed"
          :url="episode.embedUrl"
          :title="episode.title"
          :poster="episode.imageUrl"
        />
      </div>

      <div
        v-if="episode.summary"
        class="mt-8 max-w-2xl text-base leading-relaxed whitespace-pre-line text-ink md:text-lg"
      >
        {{ episode.summary }}
      </div>
      <p v-if="episode.guests.length" class="mt-4 text-sm text-ink-muted">With {{ episode.guests.join(', ') }}</p>

      <div class="mt-8"><PodcastShare :url="url" :title="episode.title" /></div>

      <section v-if="episode.transcript" class="mt-10" aria-labelledby="transcript-title">
        <details class="card-surface group">
          <summary
            class="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-lg font-bold text-ink [&::-webkit-details-marker]:hidden"
          >
            <span id="transcript-title">Transcript</span>
            <Icon name="lucide:chevron-down" class="size-5 transition-transform group-open:rotate-180" />
          </summary>
          <div
            class="max-w-none space-y-4 px-5 pb-6 leading-relaxed text-ink-muted [&_a]:text-accent-ink [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_h3]:font-bold [&_h3]:text-ink [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
            v-html="episode.transcript"
          />
        </details>
      </section>

      <nav v-if="data?.newer || data?.older" class="mt-12 grid gap-4 md:grid-cols-2" aria-label="More episodes">
        <PodcastEpisodeCard v-if="data?.newer" :episode="data.newer" />
        <PodcastEpisodeCard v-if="data?.older" :episode="data.older" class="md:col-start-2" />
      </nav>

      <div class="mt-12"><PodcastSubmitCta compact /></div>
    </article>
  </div>
</template>
