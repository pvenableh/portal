<script setup lang="ts">
const props = withDefaults(
  defineProps<{ image?: string; title?: string; text?: string; link?: { url: string | null; text: string } }>(),
  {
    image: '47b6f3dc-c307-4d60-be2b-63a2bbb89d78',
    title: '',
    text: '',
    link: () => ({ url: null, text: 'View' }),
  },
)

const assetUrl = useAssetUrl()
const image = computed(() => (props.image ? `url(${assetUrl(props.image, 'medium')})` : ''))
</script>
<template>
  <div class="callout-card">
    <div class="callout-card__image" :style="{ backgroundImage: image }"></div>
    <h5 class="callout-card__title">{{ title }}</h5>
    <div class="callout-card__text" v-html="text"></div>
    <a v-if="link.url" :href="link.url" class="uppercase text-xs tracking-wide font-bold">
      {{ link.text }}
      <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
    </a>
  </div>
</template>
<style scoped>
@reference "~/assets/css/main.css";

.callout-card {
  border-radius: 4px;
  max-width: 300px;
  height: 350px;
  @apply w-full text-white flex items-center justify-center flex-col shadow-lg mb-8 relative overflow-hidden;

  @media (min-width: 48rem) {
  }

  &__image {
    height: 350px;
    border-radius: 4px;
    background-color: rgba(0, 0, 0, 0.5);
    transition: all 0.3s var(--curve);
    @apply absolute w-full h-full text-white flex items-center justify-center flex-col bg-cover bg-center bg-no-repeat bg-blend-darken z-[0];
  }

  &__title {
    color: var(--cyan2);
    font-size: 32px;
    transition: all 0.3s var(--curve);
    @apply uppercase font-bold tracking-wide z-[10];
  }

  &__text {
    transition: all 0.3s var(--curve);
    @apply text-xs font-bold tracking-wide z-[10];
  }

  a {
    @media (min-width: 64rem) {
      transform: translateY(100px);
    }

    @apply uppercase text-xs tracking-wide font-bold absolute bottom-[20px];
  }
}

.callout-card:hover {
  .callout-card__image {
    background-color: rgba(0, 0, 0, 0.7);
    transform: scale(1.1);
  }

  .callout-card__title {
    @media (min-width: 64rem) {
      transform: translateY(-15px);
    }
  }

  .callout-card__text {
    @media (min-width: 64rem) {
      transform: translateY(-20px);
    }
  }

  a {
    transform: translateY(0);
    color: var(--cyan2);
  }
}
</style>
