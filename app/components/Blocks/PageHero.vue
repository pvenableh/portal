<script setup lang="ts">
/**
 * PageHero: the hero of the content pages. The same Directus page record as PageHeader (title word, caption and
 * background photo, edited by staff under Pages), on AppPageHeader, with the question the page answers as its lead line.
 *
 *   <BlocksPageHero path="events" question="What is happening in the Southern Tier?" />
 *
 * `path` is the page's url key in Directus (the route name). Slot `actions` sits under the lead line.
 */
import type { Page } from '#shared/directus/rows'

const props = withDefaults(defineProps<{ path: string; question: string; size?: 'sm' | 'md' | 'lg' }>(), { size: 'md' })

const assetUrl = useAssetUrl()
const DEFAULT_BACKGROUND = '387825b1-f1d4-41d9-aca5-66eff7a8da61'
const { data: page } = await useFetch<Page | null>(() => `/api/page/${props.path}`)

const word = computed(() => page.value?.title_word ?? null)
const caption = computed(() => page.value?.caption ?? null)
const image = computed(() => assetUrl(page.value?.background_image || DEFAULT_BACKGROUND, 'large'))
</script>

<template>
  <AppPageHeader :image="image" :size="size">
    <template v-if="word" #title>
      <BlocksSo />
      {{ word }}
    </template>
    <p class="text-xl font-regular leading-snug text-white md:text-2xl">{{ question }}</p>
    <div v-if="caption" class="mt-3 text-sm text-white/80 md:text-base" v-html="caption"></div>
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </AppPageHeader>
</template>
