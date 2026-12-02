<script setup>
const route = useRoute();
const { readItems } = useDirectusItems();
const projects = await readItems('projects', {
  fields: ['*,counties.counties_id.county'],
  filter: {
    status: {
      _neq: 'archived',
    },
  },
});
const locations = computed(() => {
  return projects.filter(
    (item) => item.location && item.location.coordinates
  )
})

const amountAwarded = computed(() => {
  return projects.reduce((acc, item) => {
    if (!item.total_amount_awarded) {
      return acc
    } else {
      const amount = parseInt(item.total_amount_awarded.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
const jobsCreated = computed(() => {
  return projects.reduce((acc, item) => {
    if (!item.jobs_created) {
      return acc
    } else {
      const amount = parseInt(item.jobs_created.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
const businessesServed = computed(() => {
  return projects.reduce((acc, item) => {
    if (!item.businesses_served) {
      return acc
    } else {
      const amount = parseInt(item.businesses_served.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
const search = ref('')
const filteredProjects = computed(() => {
  if (!search.value) return projects
  const term = search.value.toLowerCase()
  return projects.filter((project) => {
    return (
      project.name?.toLowerCase().includes(term) ||
      project.category?.toLowerCase().includes(term) ||
      project.investor?.toLowerCase().includes(term) ||
      project.sponsor?.toLowerCase().includes(term) ||
      project.description?.toLowerCase().includes(term)
    )
  })
})
const colors = ref([
  {
    color: '#1bfa9b',
    category: 'Economic Development',
  },
  {
    color: '#fa3d1b',
    category: 'Asset / Infrastructure Development',
  },
  {
    color: '#7a524b',
    category: 'Community Development',
  },
  {
    color: '#49a57e',
    category: 'Shared Services / Planning',
  },
  {
    color: '#ba5543;',
    category: 'Workforce / Education Development',
  },
])
</script>
<template>
  <div class="relative mb-24 flex flex-col items-center justify-center projects">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <!-- <div
      class="w-full flex items-center justify-center flex-col projects__totals"
    >
      <h1 class="uppercase">Project Stats:</h1>

       <h2 v-if="jobsCreated" class="uppercase">
        <span class="font-bold">{{ jobsCreated.toLocaleString() }}</span>
        Jobs Created
      </h2>
      <h2 v-if="businessesServed" class="uppercase">
        <span class="font-bold">{{ businessesServed.toLocaleString() }}</span>
        Businesses Served
      </h2> 
    </div> -->
    <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Public Projects" class="" />
      <client-only>
        <Map :items="locations" :colors="colors" collection="Projects" />
      </client-only>
    </div>
    <!-- <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Completed Projects" class="" />

      <MapTwo :items="locations" collection="Projects" />
    </div> -->
    <div class="w-full px-6 flex items-center justify-center flex-col my-20">
      <div class="w-full max-w-xl mb-8">
        <input v-model="search" type="text" placeholder="Search projects..."
          class="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent" />
      </div>
      <p v-if="search && filteredProjects.length === 0" class="text-gray-500 mb-8">No projects found matching "{{ search
        }}"</p>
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
