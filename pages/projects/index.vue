<script setup>
const { $directus, $readItems } = useNuxtApp()
const { data: projects } = await useAsyncData('projects', () => {
  return $directus.request(
    $readItems('projects', {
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
  return projects.value.filter(
    (item) => item.location && item.location.coordinates
  )
})
// const projectTotals = computed(() => {
//   const counts = projects.value.reduce((accumulator, item) => {
//     accumulator[item.category] = (accumulator[item.category] || 0) + 1
//     return accumulator
//   }, {})

//   return Object.keys(counts).map((category) => ({
//     category,
//     count: counts[category],
//   }))
// })
</script>
<template>
  <div
    class="relative mb-24 flex flex-col items-center justify-center projects"
  >
    <BlocksPageHeader page="projects"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Completed Projects" class="" />
      <Map :items="locations" />
    </div>
    <div class="w-full px-6 flex items-center justify-center flex-col my-20">
      <ProjectsProjectCard
        v-for="project in projects"
        :key="project.id"
        :project="project"
      />
    </div>
  </div>
</template>
<style scoped></style>
