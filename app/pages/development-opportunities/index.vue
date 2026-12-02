<script setup lang="ts">
import type { DevelopmentOpportunity } from '#shared/directus/schema'

const route = useRoute()
const { data: properties } = await useFetch<DevelopmentOpportunity[]>('/api/opportunities', { default: () => [] })
</script>

<template>
  <div class="investments relative mb-24 flex flex-col items-center justify-center">
    <BlocksPageHeader v-if="route.name" :path="String(route.name)"></BlocksPageHeader>
    <div class="flex flex-col items-center justify-center my-20">
      <CardsPropertyCard v-for="(property, index) in properties" :key="index" :property="property" />
    </div>
  </div>
</template>
<style>
@reference "~/assets/css/main.css";

.investments {
  h1 {
    font-size: 5vw;
    color: var(--navy);
    @apply relative uppercase tracking-wider;

    @media (min-width: 80rem) {
      font-size: 64px;
    }
  }

  h1::after {
    content: '';
    width: 70%;
    height: 2px;
    background: var(--cyan2);
    bottom: -10px;
    left: 15%;
    @apply absolute;

    @media (min-width: 80rem) {
      heigtht: 5px;
      left: 25%;
      width: 50%;
    }
  }

  .new-york-state {
    right: 10%;
    z-index: 0;
    margin-top: -110px;
    @apply absolute;

    @media (min-width: 48rem) {
      margin-top: -40px;
    }

    svg {
      height: auto;
      width: 160px;

      @media (min-width: 48rem) {
        width: 280px;
      }
    }
  }

  &__intro {
    z-index: 10;

    h3 {
      font-size: 14px;
      @apply tracking-wider;
    }
  }
}
</style>
