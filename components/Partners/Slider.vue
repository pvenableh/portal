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
  <div
    class="w-full mt-10 mb-20 flex items-center justify-center flex-col partners-slider"
  >
    <BlocksPageHeadingOne :title="title" class="inline mb-6" />
    <BlocksPageHeadingTwo :title="subtitle" class="mb-6" />
    <h5 class="page__heading-three mb-6">
      Total of <span class="font-bold">{{ items.length }}</span> {{ label }}
    </h5>
    <div class="w-full block">
      <Swiper
        :autoplay="false"
        :slides-per-view="'auto'"
        :space-between="30"
        :centered-slides="false"
        :center-insufficient-slides="true"
        class="partners-slider"
      >
        <SwiperSlide v-for="item in items" :key="item.id" class="">
          <PartnersPartnerCard :partner="item" class="m-4" />
        </SwiperSlide>
      </Swiper>
    </div>
  </div>
</template>
<style scoped>
.partners-slider {
  .swiper-slide {
    width: 225px;
  }
}
</style>
