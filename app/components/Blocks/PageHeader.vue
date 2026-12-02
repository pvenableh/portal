<script setup lang="ts">
import type { Page } from '#shared/directus/schema'

const props = defineProps<{ path: string }>()

const assetUrl = useAssetUrl()
const DEFAULT_BACKGROUND = '387825b1-f1d4-41d9-aca5-66eff7a8da61'

const { data: page } = await useFetch<Page | null>(() => `/api/page/${props.path}`)

const word = computed(() => page.value?.title_word ?? null)
const caption = computed(() => page.value?.caption ?? null)
const backgroundImage = computed(() =>
  page.value ? `url(${assetUrl(page.value.background_image || DEFAULT_BACKGROUND, 'large')})` : null,
)
</script>
<template>
  <div class="page-header">
    <h2 v-if="word" class="page-header__title">
      <BlocksSo />
      {{ word }}
    </h2>
    <div v-if="caption" class="page-header__caption" v-html="caption"></div>
    <h5 v-if="word" class="page-header__closing">It's SO {{ word }}. It's So-Tier.</h5>
  </div>
</template>
<style scoped>
@reference "~/assets/css/main.css";

.page-header {
  min-height: 440px;
  background-image: v-bind(backgroundImage);
  background-color: rgba(0, 0, 0, 0.65);
  background-blend-mode: darken;
  color: var(--white);
  box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.85);

  @apply bg-cover bg-center bg-no-repeat lg:bg-fixed flex flex-col items-center justify-center relative w-full p-6;

  @media (min-width: 48rem) {
    min-height: 600px;
  }

  @media (min-width: 64rem) {
  }

  &__title {
    font-size: 10vw;
    @apply uppercase;

    @media (min-width: 40rem) {
      font-size: 8vw;
    }

    .so {
      @apply font-bold;
    }
  }

  &__caption {
    @apply text-left w-full max-w-4xl mt-4;
  }

  &__closing {
    @apply text-left w-full max-w-4xl mt-4 font-bold;
  }
}
</style>
