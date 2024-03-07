<script setup>
const { $directus, $readItems } = useNuxtApp()
const route = useRoute()
const { data: projects } = await useAsyncData('projects', () => {
  return $directus.request(
    $readItems('projects', {
      fields: ['*,counties.counties_id.county'],
      filter: {
        status: {
          _neq: 'archived',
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

const amountAwarded = computed(() => {
  return projects.value.reduce((acc, item) => {
    if (!item.total_amount_awarded) {
      return acc
    } else {
      const amount = parseInt(item.total_amount_awarded.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
const jobsCreated = computed(() => {
  return projects.value.reduce((acc, item) => {
    if (!item.jobs_created) {
      return acc
    } else {
      const amount = parseInt(item.jobs_created.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
const businessesServed = computed(() => {
  return projects.value.reduce((acc, item) => {
    if (!item.businesses_served) {
      return acc
    } else {
      const amount = parseInt(item.businesses_served.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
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
      <BlocksPageHeadingOne title="Completed Projects" class="" />
      <client-only>
        <Map :items="locations" :colors="colors" collection="Projects" />
      </client-only>
    </div>
    <!-- <div class="w-full flex items-center justify-center flex-col my-12">
      <BlocksPageHeadingOne title="Completed Projects" class="" />

      <MapTwo :items="locations" collection="Projects" />
    </div> -->
    <div class="w-full px-6 flex items-center justify-center flex-col my-20">
      <ProjectsProjectCard v-for="project in projects" :key="project.id" :project="project" />
    </div>
  </div>
</template>
<style scoped></style>
