<script setup lang="ts">
/**
 * One section of the Rebuilding So-Tier story page: an eyebrow, a heading, paragraphs, extras (default slot) and the
 * next steps (actions slot). While the words are a stand-in (`block.placeholder`) a "Draft copy" chip says so.
 */
import type { RebuildingBlock } from '#shared/rebuilding'

defineProps<{ id: string; eyebrow: string; block: RebuildingBlock; icon?: string }>()
</script>

<template>
  <section
    :id="id"
    :aria-labelledby="`${id}-title`"
    class="mx-auto w-full max-w-5xl scroll-mt-24 px-5 py-12 md:px-8 md:py-16"
  >
    <p class="eyebrow text-accent-ink flex items-center gap-2">
      <Icon v-if="icon" :name="`lucide:${icon}`" class="size-4" aria-hidden="true" />
      {{ eyebrow }}
    </p>
    <h2 :id="`${id}-title`" class="mt-2 text-3xl leading-tight font-light text-ink md:text-4xl">{{ block.heading }}</h2>
    <p
      v-if="block.placeholder"
      class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-foreground/[0.07] px-3 py-1 text-xs font-bold text-ink-muted"
    >
      <Icon name="lucide:pencil-line" class="size-3.5" aria-hidden="true" />
      Draft copy: staff will replace this text
    </p>
    <div class="mt-4 max-w-2xl space-y-4 text-base leading-relaxed text-ink-muted md:text-lg">
      <p v-for="(p, i) in block.paragraphs" :key="i">{{ p }}</p>
    </div>
    <div v-if="$slots.default" class="mt-8"><slot /></div>
    <div v-if="$slots.actions" class="mt-8 flex flex-wrap gap-3"><slot name="actions" /></div>
  </section>
</template>
