<script setup>
const { $directus, $readItems } = useNuxtApp()
const route = useRoute()
const { data: news } = await useAsyncData('news', () => {
  return $directus.request(
    $readItems('news', {
      fields: ['*'],
      filter: {
        status: {
          _eq: 'published',
        },
      },
    })
  )
})
</script>

<template>
  <div class="w-full relative mb-24 flex flex-col items-center justify-center stories">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Get the Scoop" class="" />
      <div class="w-full max-w-7xl grid gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 my-12">
        <CardsNewsCard v-for="(item, index) in news" :key="index" :article="item" />
      </div>
    </div>
  </div>
</template>
<style></style>
