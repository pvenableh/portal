<script setup>
const props = defineProps({
  partners: {
    type: Array,
    default: () => [],
  },
  title: {
    type: String,
    default: null,
  },
  subtitle: {
    type: String,
    default: null,
  },
  label: {
    type: String,
    default: null,
  },
  category: {
    type: String,
    default: null,
  },
})
const items = computed(() => {
  return props.partners.filter((item) => {
    return item.category.includes(props.category)
  })
})
</script>
<template>
  <div class="w-full mt-10 mb-20 partners-slider">
    <BlocksPageSubheading :title="title" class="inline" />
    <h2 class="partners-slider__subtitle">{{ subtitle }}</h2>
    <h5 class="partners-slider__label">
      Total of <span class="font-bold">{{ items.length }}</span> {{ label }}
    </h5>
    <Swiper
      :autoplay="false"
      :slides-per-view="'auto'"
      :space-between="30"
      :centered-insufficient-slides="true"
      class="partners-slider"
    >
      <SwiperSlide v-for="item in items" :key="item.id" class="">
        <PartnersPartnerCard :partner="item" class="m-4" />
      </SwiperSlide>
    </Swiper>
  </div>
</template>
<style scoped>
.partners-slider {
  @media (min-width: theme('screens.md')) {
  }
  &__subtitle {
    font-size: 16px;
    line-height: 1.2em;
    @apply text-center uppercase font-bold mt-6;
    @media (min-width: theme('screens.md')) {
      font-size: 20px;
    }
  }
  &__label {
    font-size: 12px;
    @apply text-center uppercase mt-2 mb-6;
    @media (min-width: theme('screens.md')) {
      font-size: 14px;
    }
  }
  .swiper-slide {
    width: 225px;
  }
}
</style>
