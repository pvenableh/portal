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
  <div class="relative mb-24 flex flex-col items-center justify-center stories">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <div class="min-h-[450px] w-full flex flex-col items-center justify-center">
      <p>Coming soon.</p>
    </div>
  </div>
</template>
<style lang="postcss"></style>
