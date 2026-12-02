<script setup lang="ts">
import type { Page } from '#shared/directus/schema'

const props = defineProps<{ path: string }>()

const assetUrl = useAssetUrl()
const DEFAULT_BACKGROUND = '387825b1-f1d4-41d9-aca5-66eff7a8da61'

const { data: page } = await useFetch<Page | null>(() => `/api/page/${props.path}`)

const word = computed(() => page.value?.title_word ?? null)
const caption = computed(() => page.value?.caption ?? null)
const backgroundImage = computed(() =>
  page.value ? assetUrl(page.value.background_image || DEFAULT_BACKGROUND, 'large') : null,
)
</script>
<template>
  <AppPageHeader :image="backgroundImage" size="lg">
    <template v-if="word" #title>
      <BlocksSo />
      {{ word }}
    </template>
    <div v-if="caption" v-html="caption"></div>
    <template v-if="word" #closing>It's SO {{ word }}. It's So-Tier.</template>
  </AppPageHeader>
</template>
