<script setup>
const { $directus, $readItems } = useNuxtApp()
const { data: page } = await useAsyncData('page', () => {
  return $directus.request(
    $readItems('pages', {
      fields: ['*, seo.*'],
      filter: {
        page: {
          _eq: 'partners',
        },
      },
    })
  )
})

const { data: partners } = await useAsyncData('partners', () => {
  return $directus.request(
    $readItems('partners', {
      fields: [
        'category,email,logo,partner,phone,service_one.name,service_two.name,service_three.name,service_four.name,sort,status,website',
      ],
      filter: {
        status: {
          _eq: 'published',
        },
      },
    })
  )
})

const stats = ref([])

const categoryTotals = computed(() => {
  partners.value.forEach((item) => {
    item.category.forEach((category) => {
      const index =  stats.value.findIndex(
        (obj) => obj.text === category
      )
      if (index !== -1) {
        stats.value[index].number++
      } else {
        stats.value.push({ text: category, number: 1 })
      }
    })
  })
})




</script>

<template>
  <div
    class="relative mb-24 flex flex-col items-center justify-center partners"
  >
    <BlocksPageHeader page="partners" :stats="stats"></BlocksPageHeader>
    <div class="w-full">
      <BlocksPageSubheading title="Discover Southern Tier" class="inline" />
    </div>
  </div>
</template>
<style lang="postcss"></style>
