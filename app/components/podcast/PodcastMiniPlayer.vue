<script setup lang="ts">
/**
 * A floating glass bar (a control, so glass is allowed) that shows what is playing while the visitor moves around the
 * Rebuilding So-Tier section. Hidden when nothing has been played, and on the page of the episode that is playing
 * (the full player is right there).
 */
import { episodePath, formatClock } from '#shared/podcast'

const player = usePodcastPlayer()
const route = useRoute()

const visible = computed(() => !!player.current.value && route.path !== episodePath(player.current.value.slug))
const progress = computed(() => (player.duration.value ? Math.min(player.time.value / player.duration.value, 1) : 0))
</script>

<template>
  <Transition name="mini">
    <div
      v-if="visible && player.current.value"
      role="region"
      aria-label="Now playing"
      class="glass-surface fixed inset-x-3 bottom-[calc(var(--toolbar-h)+var(--safe-bottom)+1.25rem)] z-40 mx-auto flex max-w-xl items-center gap-3 overflow-hidden rounded-full py-2 pr-3 pl-2 md:bottom-5"
    >
      <button
        type="button"
        class="ios-press grid size-11 shrink-0 place-items-center rounded-full bg-brand-navy text-white dark:bg-brand-aqua dark:text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        :aria-label="player.playing.value ? 'Pause' : 'Play'"
        @click="player.toggle()"
      >
        <Icon :name="player.playing.value ? 'lucide:pause' : 'lucide:play'" class="size-5" />
      </button>
      <NuxtLink :to="episodePath(player.current.value.slug)" class="min-w-0 flex-1">
        <span class="block truncate text-sm font-bold text-ink">{{ player.current.value.title }}</span>
        <span class="block text-xs tabular-nums text-ink-muted">
          {{ formatClock(player.time.value) }}
          <template v-if="player.duration.value">/ {{ formatClock(player.duration.value) }}</template>
        </span>
      </NuxtLink>
      <button
        type="button"
        class="ios-press grid size-11 shrink-0 place-items-center rounded-full hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-ring"
        aria-label="Forward 30 seconds"
        @click="player.skip(30)"
      >
        <Icon name="lucide:rotate-cw" class="size-5" />
      </button>
      <span
        class="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand-aqua"
        :style="{ transform: `scaleX(${progress})` }"
        aria-hidden="true"
      />
    </div>
  </Transition>
</template>

<style>
.mini-enter-active,
.mini-leave-active {
  transition:
    opacity var(--duration-base) var(--ease-ios),
    translate var(--duration-base) var(--ease-ios);
}
.mini-enter-from,
.mini-leave-to {
  opacity: 0;
  translate: 0 1rem;
}
@media (prefers-reduced-motion: reduce) {
  .mini-enter-active,
  .mini-leave-active {
    transition: opacity var(--duration-fast) linear;
  }
  .mini-enter-from,
  .mini-leave-to {
    translate: none;
  }
}
</style>
