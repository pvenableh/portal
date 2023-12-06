<script setup>
const props = defineProps({
  page: {
    type: String,
    default: null,
  },
  stats: {
    type: Array,
    default: null,
  },
})
const { $directus, $readItems } = useNuxtApp()
const { data: page } = await useAsyncData('page', () => {
  return $directus.request(
    $readItems('pages', {
      fields: ['*, seo.*'],
      filter: {
        page: {
          _eq: props.page,
        },
      },
    })
  )
})
const word = ref(null)
const caption = ref(null)
const backgroundImage = ref(null)

if (page.value[0].title_word) word.value = page.value[0].title_word

if (page.value[0].caption) caption.value = page.value[0].caption

if (page.value[0].background_image) {
  backgroundImage.value = `url(https://manage.so-tier.com/assets/${page.value[0].background_image}?key=large)`
} else {
  backgroundImage.value =
    'url(https://manage.so-tier.com/assets/387825b1-f1d4-41d9-aca5-66eff7a8da61?key=large)'
}
//   if(props.stats) {
// const filteredStats = computed(() => {
//   return props.stats.filter((obj) => {
//     return obj.number > 2
//   })
// })
//   }
</script>
<template>
  <div class="page-header">
    <h2 v-if="word" class="page-header__title">
      <span class="so">So</span> {{ word }}
    </h2>
    <div
      v-if="stats && filteredStats"
      class="w-full flex flex-row items-center justify-center"
    >
      <BlocksStatisticsText
        v-for="(stat, index) in filteredStats"
        :key="index"
        :number="stat.number"
        :text="stat.text"
      />
    </div>
    <div v-if="caption" class="page-header__caption" v-html="caption"></div>
    <h5 v-if="word" class="page-header__closing">
      It's SO {{ word }}. It's So-Tier.
    </h5>
  </div>
</template>
<style scoped>
.page-header {
  min-height: 400px;
  background-image: v-bind(backgroundImage);
  background-color: rgba(0, 0, 0, 0.65);
  background-blend-mode: darken;
  color: var(--white);
  box-shadow: inset 0 0 0 1000px rgba(0, 0, 0, 0.15);
  @apply bg-cover bg-center bg-no-repeat lg:bg-fixed flex flex-col items-center justify-center relative w-full p-6;
  @media (min-width: theme('screens.md')) {
    min-height: 600px;
  }
  .so {
    @apply relative;
  }
  .so::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 100%;
    height: 4px;
    background-color: var(--cyan2);
    @media (min-width: theme('screens.md')) {
      bottom: 0px;
    }
  }
  &__title {
    font-size: 10vw;
    @apply font-bold uppercase;
    @media (min-width: theme('screens.sm')) {
      font-size: 8vw;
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
