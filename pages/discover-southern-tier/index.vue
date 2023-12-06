<script setup>
const { $directus, $readItems } = useNuxtApp()
const { data: assets } = await useAsyncData('assets', () => {
  return $directus.request(
    $readItems('assets', {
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
  <div class="relative mb-24 flex flex-col items-center justify-center assets">
    <BlocksPageHeader page="discover"></BlocksPageHeader>
  </div>
</template>
<style lang="postcss"></style>
