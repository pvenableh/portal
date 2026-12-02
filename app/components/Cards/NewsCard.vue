<script setup lang="ts">
import type { News } from '#shared/directus/schema'

const props = defineProps<{ article: News }>()

const assetUrl = useAssetUrl()
const description = computed(() => (props.article.article ? truncateHTML(props.article.article, 120) : ''))
</script>
<template>
  <div class="relative news-card">
    <div class="w-full h-60 relative overflow-hidden flex items-center justify-center news-card__image">
      <img
        v-if="article.image"
        :src="assetUrl(article.image, 'medium')"
        :alt="article.title + ' image'"
        class="absolute"
      />
    </div>
    <div class="relative news-card__content">
      <h2 class="uppercase font-bold">{{ truncateHTML(article.title, 120) }}</h2>
      <p class="text-sm">{{ description }}</p>
    </div>
    <a
      :href="article.link ?? undefined"
      target="_blank"
      class="absolute bottom-[10px] uppercase tracking-wide font-bold text-sm text-sky-700"
    >
      Read
      <span v-if="article.external_article">
        Article
        <Icon name="lucide:square-arrow-out-up-right" />
      </span>
      <span v-else>
        More
        <Icon name="lucide:arrow-right" />
      </span>
    </a>
  </div>
</template>
<style scoped>
@reference "~/assets/css/main.css";

.news-card {
  width: 100%;
  max-width: 400px;

  border: 1px solid #e5e5e5;
  border-radius: 5px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  padding-bottom: 1.5rem;
  @apply mx-auto;

  @media (min-width: 48rem) {
  }

  &__image {
    height: 180px;
    background: rgba(0, 0, 0, 0.25);
    box-shadow: inset 0px -2px 50px rgba(0, 0, 0, 0.25);
  }

  &__content {
    padding: 1rem;

    h2 {
      font-size: 1rem;
      margin-bottom: 0.5rem;
      line-height: 1.2rem;
    }

    p {
      font-size: 0.8rem;
      line-height: 1rem;
    }
  }

  a {
    font-size: 12px;
    padding-left: 1rem;
  }
}
</style>
