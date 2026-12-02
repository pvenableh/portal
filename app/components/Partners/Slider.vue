<script setup lang="ts">
import type { Partner } from '#shared/directus/schema'

const props = withDefaults(
  defineProps<{ partners?: Partner[]; title?: string; subtitle?: string; label?: string; category: string }>(),
  { partners: () => [], title: '', subtitle: '', label: '' },
)

const items = computed(() => props.partners.filter((item) => item.category?.includes(props.category)))
</script>
<template>
  <div class="w-full mt-10 mb-20 flex items-center justify-center flex-col partners-slider">
    <BlocksPageHeadingOne :title="title" class="inline mb-6" />
    <BlocksPageHeadingTwo :title="subtitle" class="mb-6" />
    <h5 class="page__heading-three mb-6">
      Total of
      <span class="font-bold">{{ items.length }}</span>
      {{ label }}
    </h5>
    <div class="w-full block">
      <swiper-container
        slides-per-view="auto"
        :space-between="30"
        :centered-slides="false"
        :center-insufficient-slides="true"
        class="partners-slider"
      >
        <swiper-slide v-for="item in items" :key="item.id">
          <PartnersPartnerCard :partner="item" class="m-4" />
        </swiper-slide>
      </swiper-container>
    </div>
  </div>
</template>
<style scoped>
swiper-slide {
  width: 225px;
}
</style>
