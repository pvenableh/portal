<script setup>
const { $directus, $readItems } = useNuxtApp()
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
    <BlocksPageHeader page="stories"></BlocksPageHeader>
  </div>
</template>
<style lang="postcss"></style>
