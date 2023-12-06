<script setup>
const { $directus, $readItems } = useNuxtApp()

const { data: businesses } = await useAsyncData('businesses', () => {
  return $directus.request(
    $readItems('businesses', {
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
  <div
    class="relative mb-24 flex flex-col items-center justify-center industries"
  >
    <BlocksPageHeader page="industries"></BlocksPageHeader>
  </div>
</template>
<style lang="postcss"></style>
