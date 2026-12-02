<script setup lang="ts">
/**
 * AppPageHeader: a page's hero. It runs under the fixed glass header (the top padding clears it), over a photo with a
 * navy scrim, or on plain brand navy without one.
 *
 *   <AppPageHeader eyebrow="Discover" title="The Southern Tier" :image="url">Eight counties, one region.</AppPageHeader>
 *
 * Slots: title (replaces the plain title, e.g. "So" + a word), default (caption, may be HTML), actions, closing.
 * `size`: sm (compact, for detail pages) | md | lg (default, full hero).
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '~/utils/cn'

const props = withDefaults(
  defineProps<{
    title?: string
    eyebrow?: string
    image?: string | null
    size?: 'sm' | 'md' | 'lg'
    class?: HTMLAttributes['class']
  }>(),
  { title: undefined, eyebrow: undefined, image: null, size: 'lg', class: undefined },
)
const sizes = { sm: 'min-h-[18rem]', md: 'min-h-[26rem]', lg: 'min-h-[28rem] md:min-h-[36rem]' }
const bg = computed(() => (props.image ? `url(${props.image})` : 'none'))
</script>

<template>
  <header
    :class="
      cn(
        'relative isolate flex w-full flex-col items-center justify-center overflow-hidden bg-brand-navy bg-cover bg-center px-6 pt-[calc(var(--header-h)+var(--safe-top)+2rem)] pb-12 text-white',
        sizes[props.size],
        props.class,
      )
    "
    :style="{ backgroundImage: bg }"
  >
    <div
      class="absolute inset-0 -z-10 bg-gradient-to-b from-brand-navy/80 via-brand-navy/55 to-brand-navy/80"
      aria-hidden="true"
    />
    <div class="flex w-full max-w-4xl flex-col items-start gap-3">
      <p v-if="eyebrow" class="eyebrow text-brand-aqua">{{ eyebrow }}</p>
      <h1 v-if="title || $slots.title" class="font-light text-[clamp(2.5rem,9vw,5.5rem)] leading-[1.02] uppercase">
        <slot name="title">{{ title }}</slot>
      </h1>
      <div v-if="$slots.default" class="max-w-2xl text-base text-white/90 md:text-lg"><slot /></div>
      <div v-if="$slots.actions" class="mt-2 flex flex-wrap gap-3"><slot name="actions" /></div>
      <p v-if="$slots.closing" class="mt-2 font-bold"><slot name="closing" /></p>
    </div>
  </header>
</template>
