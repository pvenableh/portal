<script setup lang="ts">
/**
 * The full audio player for one uploaded episode: play/pause, back 15 s, forward 30 s, a seek slider, elapsed and
 * remaining time, and playback speed. It drives the section's shared audio (usePodcastPlayer), so the episode keeps
 * playing, and shows in the mini player, when the visitor moves to another page of the section.
 *
 *   <PodcastPlayer :episode="episode" />
 */
import type { PodcastEpisode } from '#shared/podcast'
import { formatClock } from '#shared/podcast'
import { cn } from '~/utils/cn'

const props = defineProps<{ episode: PodcastEpisode }>()
const player = usePodcastPlayer()

const mine = computed(() => player.current.value?.id === props.episode.id)
const resumeAt = ref(0)
onMounted(() => (resumeAt.value = savedPosition(props.episode.id)))

const total = computed(() =>
  mine.value && player.duration.value ? player.duration.value : (props.episode.durationSeconds ?? 0),
)
const now = computed(() => (mine.value ? player.time.value : 0))
const isPlaying = computed(() => mine.value && player.playing.value)
const failed = computed(() => mine.value && player.failed.value)

function onSeek(e: Event) {
  const value = Number((e.target as HTMLInputElement).value)
  if (!mine.value) return
  player.seek(value)
}
const button =
  'ios-press grid place-items-center rounded-full text-foreground hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
</script>

<template>
  <section class="card-surface p-4 md:p-5" :aria-label="`Audio player: ${episode.title}`">
    <div class="flex items-center gap-2 md:gap-3">
      <button
        type="button"
        :class="cn(button, 'size-11')"
        aria-label="Back 15 seconds"
        :disabled="!mine"
        :style="{ opacity: mine ? 1 : 0.4 }"
        @click="player.skip(-15)"
      >
        <Icon name="lucide:rotate-ccw" class="size-5" />
      </button>
      <button
        type="button"
        class="ios-press grid size-14 shrink-0 place-items-center rounded-full bg-brand-navy text-white dark:bg-brand-aqua dark:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        :aria-label="isPlaying ? 'Pause' : mine || !resumeAt ? 'Play' : `Resume at ${formatClock(resumeAt)}`"
        @click="player.toggle(episode)"
      >
        <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="size-6" />
      </button>
      <button
        type="button"
        :class="cn(button, 'size-11')"
        aria-label="Forward 30 seconds"
        :disabled="!mine"
        :style="{ opacity: mine ? 1 : 0.4 }"
        @click="player.skip(30)"
      >
        <Icon name="lucide:rotate-cw" class="size-5" />
      </button>

      <div class="ml-auto flex items-center gap-1">
        <button
          type="button"
          :class="cn(button, 'h-11 min-w-12 px-3 text-base font-bold tabular-nums')"
          :aria-label="`Playback speed ${player.rate.value} times. Change speed`"
          @click="player.nextRate()"
        >
          {{ player.rate.value }}×
        </button>
      </div>
    </div>

    <div class="mt-3">
      <input
        type="range"
        class="block h-6 w-full cursor-pointer accent-[var(--brand-navy,#011529)] dark:accent-[var(--brand-aqua,#00ffff)]"
        min="0"
        :max="Math.max(total, 1)"
        step="1"
        :value="now"
        :disabled="!mine || !total"
        aria-label="Seek"
        :aria-valuetext="`${formatClock(now)} of ${formatClock(total)}`"
        @input="onSeek"
      />
      <div class="mt-1 flex justify-between text-xs tabular-nums text-ink-muted">
        <span>{{ formatClock(now) }}</span>
        <span v-if="total">-{{ formatClock(Math.max(total - now, 0)) }}</span>
      </div>
    </div>

    <p v-if="!mine && resumeAt" class="mt-1 text-xs text-ink-muted">
      You stopped at {{ formatClock(resumeAt) }}. Press play to pick up there.
    </p>
    <p v-if="failed" role="alert" class="mt-2 text-sm text-destructive">
      This audio could not be loaded.
      <a :href="episode.audioUrl!" class="underline">Open the file directly</a>
      .
    </p>
  </section>
</template>
