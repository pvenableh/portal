<script setup>
const { $directus, $readItems } = useNuxtApp()
const route = useRoute()
const { data: businesses } = await useAsyncData('businesses', () => {
  return $directus.request(
    $readItems('businesses', {
      fields: ['*,industry.name,industry.color'],
      limit: 1000,
      filter: {
        location: {
          _nnull: true,
        },
      },
    })
  )
})
const { data: industries } = await useAsyncData('industries', () => {
  return $directus.request(
    $readItems('industries', {
      fields: ['*'],
      filter: {
        status: {
          _eq: 'published',
        },
      },
    })
  )
})

const locations = computed(() => {
  return businesses.value.filter(
    (item) => item.location && item.location.coordinates
  )
})
</script>

<template>
  <div class="relative mb-24 flex flex-col items-center justify-center industries">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col mt-8 xl:mt-20">
      <BlocksPageHeadingOne :title="(industries.length + 1) + ' Major Industries'" class="" />
      <div class="w-full flex items-center justify-center flex-col mt-6">
        <div class="w-full flex items-center justify-center flex-row flex-wrap px-8">
          <div v-for="item in industries" :key="item.id"
            class="rounded-full h-20 w-20 lg:h-28 lg:w-28 2xl:h-36 2xl:w-36 flex items-center justify-center xl:shadow-lg industry-circle mb-1 xl:mb-0 -ml-2 first:ml-0"
            :style="'background-color:' + item.color">

            <h2
              :class="item.color === '#00FFFF' || item.color === '#D3D7DF' || item.color === '#AEFF00' ? 'text-indigo-950' : 'text-white'">
              {{ item.name }}</h2>
          </div>
          <div
            class="rounded-full h-20 w-20 lg:h-28 lg:w-28 2xl:h-36 2xl:w-36 flex items-center justify-center xl:shadow-lg industry-circle mb-1 xl:mb-0 text-white -ml-2"
            style="background-color:red">
            <h2>Tourism</h2>
          </div>
        </div>

        <MapIndustries :items="locations" collection="Businesses" class="mt-8" />
      </div>
    </div>
  </div>
</template>
<style>
.industry-circle {
  @apply shadow-lg;

  h2 {
    line-height: 1.1em;
    /* text-shadow: 0px 2px 5px rgba(0, 0, 0, 0.25); */
    font-size: 9px;
    @apply uppercase text-center font-bold px-2;

    @media (min-width: theme('screens.lg')) {
      font-size: 12px;
    }

    @media (min-width: theme('screens.2xl')) {
      font-size: 14px;
    }
  }
}
</style>
