<script setup lang="ts">
/** The episode list, newest first, with a show filter when there is more than one show. */
import type { PodcastEpisode, PodcastShow } from '#shared/podcast'

const props = defineProps<{ episodes: PodcastEpisode[]; shows: PodcastShow[] }>()

const show = ref('all')
const options = computed(() => [
  { value: 'all', label: 'All' },
  ...props.shows.map((s) => ({ value: s.slug, label: s.title })),
])
const filtered = computed(() =>
  show.value === 'all' ? props.episodes : props.episodes.filter((e) => e.show?.slug === show.value),
)
</script>

<template>
  <div>
    <div v-if="shows.length > 1" class="mb-5">
      <AppSegmented v-if="shows.length <= 3" v-model="show" label="Show" :options="options" />
      <label v-else class="flex items-center gap-3 text-sm">
        <span class="eyebrow text-ink-muted">Show</span>
        <select v-model="show" class="glass-field h-11 px-3">
          <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </label>
    </div>
    <ul v-if="filtered.length" class="grid gap-4 md:grid-cols-2">
      <li v-for="episode in filtered" :key="episode.id"><PodcastEpisodeCard :episode="episode" /></li>
    </ul>
    <AppEmpty
      v-else
      icon="mic"
      title="No episodes yet"
      description="New episodes will show up here as soon as they are published."
    />
  </div>
</template>
