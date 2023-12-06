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
</script>
<template>
  <div
    class="relative mb-24 flex flex-col items-center justify-center projects"
  >
    <BlocksPageHeader page="projects"></BlocksPageHeader>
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
