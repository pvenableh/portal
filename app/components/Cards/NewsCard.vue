<script setup lang="ts">
import type { News } from '#shared/directus/rows'

const props = defineProps<{ article: News }>()

const assetUrl = useAssetUrl()
const excerpt = computed(() => (props.article.article ? truncateHTML(props.article.article, 140) : ''))
const date = computed(() =>
  props.article.date_published
    ? parseDay(props.article.date_published).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '',
)
</script>

<template>
  <article class="card-surface flex h-full flex-col overflow-hidden">
    <div class="relative aspect-[16/10] bg-brand-navy">
      <img
        v-if="article.image"
        :src="assetUrl(article.image, 'medium')"
        :alt="`Photo for ${truncateHTML(article.title, 80)}`"
        loading="lazy"
        class="size-full object-cover"
      />
      <Icon v-else name="lucide:newspaper" class="absolute inset-0 m-auto size-9 text-brand-aqua/70" />
    </div>
    <div class="flex flex-1 flex-col gap-2 p-5">
      <p v-if="date" class="eyebrow text-ink-muted">
        <time :datetime="article.date_published ?? undefined">{{ date }}</time>
      </p>
      <h2 class="text-lg leading-snug font-bold">{{ truncateHTML(article.title, 120) }}</h2>
      <p v-if="excerpt" class="text-sm text-ink-muted">{{ excerpt }}</p>
      <div v-if="article.link" class="mt-auto pt-3">
        <AppButton :to="article.link" external>
          {{ article.external_article ? 'Read the article' : 'Read more' }}
          <Icon :name="article.external_article ? 'lucide:arrow-up-right' : 'lucide:arrow-right'" />
        </AppButton>
      </div>
    </div>
  </article>
</template>
