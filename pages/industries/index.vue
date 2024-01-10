<script setup>
const { $directus, $readItems } = useNuxtApp()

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
  <div
    class="relative mb-24 flex flex-col items-center justify-center industries"
  >
    <BlocksPageHeader page="industries"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col mt-20">
      <BlocksPageHeadingOne
        :title="industries.length + ' Major Industries'"
        class=""
      />
      <div
        class="w-full flex items-center justify-center flex-row flex-wrap mt-20"
      >
        <div
          v-for="item in industries"
          :key="item.id"
          class="rounded-full h-40 w-40 flex items-center justify-center xl:shadow-lg industry-circle mb-4 xl:mb-0 xl:-mr-8"
          :style="'background-color:' + item.color"
        >
          <h2>{{ item.name }}</h2>
        </div>

        <MapIndustries :items="locations" collection="Businesses" />
      </div>
    </div>
  </div>
</template>
<style>
.industry-circle {
  h2 {
    line-height: 1.1em;
    text-shadow: 0px 2px 5px rgba(0, 0, 0, 0.25);
    @apply uppercase text-white text-center font-bold px-2;
  }
}
</style>
