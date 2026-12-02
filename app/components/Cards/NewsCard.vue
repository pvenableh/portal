<script setup>
const props = defineProps({
  article: {
    type: Object,
    default: null,
  },
})

// let imageOne
// let imageTwo
// if (props.property.images.length) {
//   imageOne = props.property.images[0].directus_files_id
// }
// if (props.property.images.length > 1) {
//   imageTwo = props.property.images[1].directus_files_id
// }
const description = computed(() => {
  if (props.article.article) {
    return truncateHTML(props.article.article, 120)
  } else {
    return ''
  }
})
</script>
<template>
  <div class="relative news-card">
    <div class="w-full h-60 relative overflow-hidden flex items-center justify-center news-card__image">
      <img v-if="article.image" :src="'https://manage.so-tier.com/assets/' + article.image + '?key=medium'"
        :alt="article.title + ' image'" class="absolute" />
    </div>
    <div class="relative news-card__content">
      <h2 class="uppercase font-bold">{{ truncateHTML(article.title, 120) }}</h2>
      <p class="text-sm">{{ description }}</p>

    </div>
    <a :href="article.link" target="_blank"
      class="absolute bottom-[10px] uppercase tracking-wide font-bold text-sm text-sky-700 ">Read
      <span v-if="article.external_article">Article
        <UIcon name="i-heroicons-arrow-top-right-on-square" />
      </span><span v-else>More
        <UIcon name="i-heroicons-arrow-right" />
      </span>
    </a>
  </div>
</template>
<style scoped>
.news-card {
  width: 100%;
  max-width: 400px;

  border: 1px solid #e5e5e5;
  border-radius: 5px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  padding-bottom: 1.5rem;
  @apply mx-auto;

  @media (min-width: theme('screens.md')) {}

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
