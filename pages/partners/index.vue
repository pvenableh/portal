<script setup>
const { $directus, $readItems } = useNuxtApp()
const route = useRoute()
const { data: page } = await useAsyncData('page', () => {
  return $directus.request(
    $readItems('pages', {
      fields: ['*, seo.*'],
      filter: {
        url: {
          _eq: route.name,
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

const groupedByCategory = ref({})
const partnerCategories = computed(() => {
  return partners.value.forEach((item) => {
    // Iterate through each category in the 'category' array of the item
    item.category.forEach((category) => {
      // Check if the category already exists in the grouped object
      if (!groupedByCategory.value[category]) {
        // If not, create an array for the category
        groupedByCategory.value[category] = []
      }

      // Push the current item to the array of the corresponding category
      groupedByCategory.value[category].push(item)
    })
  })
})
for (const category in groupedByCategory.value) {
  if (groupedByCategory.value.hasOwnProperty(category)) {
    modifiedOutput.push({
      category: category,
      partners: groupedByCategory.value[category],
    })
  }
}
const stats = ref([])

const categoryTotals = computed(() => {
  partners.value.forEach((item) => {
    item.category.forEach((category) => {
      const index = stats.value.findIndex((obj) => obj.text === category)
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
  <div class="relative mb-24 flex flex-col items-center justify-center partners">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>

    <PartnersSlider category="Economic Developer" :partners="partners" title="Investment / Development"
      subtitle="Community & Economic Development Organizations" label="Economic Development Agencies" />
    <PartnersSlider category="Chamber" :partners="partners" title="Business Growth"
      subtitle="Chambers of Commerce / Business Development Organizations" label="Chambers of Commerce" />
    <PartnersSlider category="Planner" :partners="partners" title="Statistics & Planning" subtitle="County Planners"
      label="Planners Organizations" />
    <PartnersSlider category="Tourism" :partners="partners" title="Entertainment" subtitle="Tourism Organizations"
      label="Tourism Organizations" />
    <PartnersSlider category="Workforce" :partners="partners" title="Workforce Development"
      subtitle="Workforce Development Organizations" label="Workforce Development Organizations" />
    <PartnersSlider category="Start Up Assistance" :partners="partners" title="Get Started"
      subtitle="Incubators / Start Up Assistance / CCE / Young Professional Organizations"
      label="Entrepreneurial Organizations" />

    <!-- <PartnersSlider category="Regional" :partners="partners" title="Entertainment" subtitle="Organizations"
      label="Organizations" /> -->
  </div>
</template>
<style lang="postcss"></style>
