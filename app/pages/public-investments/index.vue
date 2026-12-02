<script setup lang="ts">
import type { Project } from '#shared/directus/schema'
import type { MapColor } from '#shared/types/portal'

const route = useRoute()
// The maps need a public Mapbox token (MAPBOX_ACCESS_TOKEN); without one the rest of the page still renders.
const hasMapToken = !!useRuntimeConfig().public.mapbox?.accessToken
const { data: projects } = await useFetch<Project[]>('/api/projects', { default: () => [] })

const locations = computed(() => projects.value.filter((item) => item.location?.coordinates))

const search = ref('')
const filteredProjects = computed(() => {
  if (!search.value) return projects.value
  const term = search.value.toLowerCase()
  return projects.value.filter((project) =>
    [project.name, project.category, project.investor, project.sponsor, project.description].some((field) =>
      field?.toLowerCase().includes(term),
    ),
  )
})

const colors: MapColor[] = [
  { color: '#1bfa9b', category: 'Economic Development' },
  { color: '#fa3d1b', category: 'Asset / Infrastructure Development' },
  { color: '#7a524b', category: 'Community Development' },
  { color: '#49a57e', category: 'Shared Services / Planning' },
  { color: '#ba5543', category: 'Workforce / Education Development' },
]
</script>
<template>
  <div class="relative mb-24 flex flex-col items-center justify-center projects">
    <BlocksPageHeader v-if="route.name" :path="String(route.name)"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Public Projects" class="" />
      <client-only v-if="hasMapToken">
        <Map :items="locations" :colors="colors" collection="Projects" />
      </client-only>
    </div>
    <div class="w-full px-6 flex items-center justify-center flex-col my-20">
      <div class="w-full max-w-xl mb-8">
        <input
          v-model="search"
          type="text"
          placeholder="Search projects..."
          class="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
        />
      </div>
      <p v-if="search && filteredProjects.length === 0" class="text-gray-500 mb-8">
        No projects found matching "{{ search }}"
      </p>
      <TransitionGroup name="project-list" tag="div" class="w-full flex flex-col items-center">
        <ProjectsProjectCard v-for="project in filteredProjects" :key="project.id" :project="project" />
      </TransitionGroup>
    </div>
  </div>
</template>
<style>
.project-list-enter-active,
.project-list-leave-active {
  transition: all 0.4s ease;
}

.project-list-enter-from,
.project-list-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.project-list-move {
  transition: transform 0.4s ease;
}

.project-list-leave-active {
  position: absolute;
}
</style>
