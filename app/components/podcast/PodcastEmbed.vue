<script setup lang="ts">
/**
 * A YouTube, Spotify or Vimeo episode that loads only when the visitor presses play: until then there is a plain button,
 * so no third-party script, cookie or iframe comes with the page. A link we do not recognise is shown as a normal link.
 */
import type { ParsedEmbed } from '#shared/podcast'

const props = defineProps<{ embed: ParsedEmbed | null; url: string | null; title: string; poster?: string | null }>()
const loaded = ref(false)
const names = { youtube: 'YouTube', spotify: 'Spotify', vimeo: 'Vimeo' } as const
const label = computed(() => (props.embed?.kind === 'spotify' ? 'Play on Spotify' : 'Play video'))
</script>

<template>
  <div
    v-if="embed"
    class="relative w-full overflow-hidden rounded-[var(--radius-card)] bg-brand-navy"
    :class="embed.kind === 'spotify' ? 'min-h-[152px]' : 'aspect-video'"
  >
    <iframe
      v-if="loaded"
      :src="embed.src"
      :title="title"
      :height="embed.height ?? undefined"
      class="block size-full border-0"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen
      loading="lazy"
    />
    <button
      v-else
      type="button"
      class="relative flex size-full min-h-[inherit] flex-col items-center justify-center gap-2 text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-aqua"
      :aria-label="`${label}: ${title}`"
      @click="loaded = true"
    >
      <img v-if="poster" :src="poster" alt="" class="absolute inset-0 size-full object-cover opacity-35" />
      <span
        class="ios-press relative inline-flex items-center gap-2.5 rounded-full bg-brand-aqua px-6 py-3 text-xs font-bold tracking-[0.2em] text-brand-navy uppercase"
      >
        <Icon name="lucide:play" class="size-4" />
        {{ label }}
      </span>
      <span class="relative text-[0.6875rem] text-white/75">Loads a player from {{ names[embed.kind] }}</span>
    </button>
  </div>
  <a v-else-if="url" :href="url" target="_blank" rel="noopener" class="font-bold text-accent-ink underline">
    Open {{ title }}
  </a>
</template>
