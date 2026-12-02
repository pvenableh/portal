<script setup lang="ts">
import type { Project } from '#shared/directus/rows'

useHead({ title: 'Public investments' })
useSeoMeta({ description: 'Public investments that are building the Southern Tier, on a map and in a list.' })

const colorMode = useColorMode()
// Left out without a Mapbox token, or when the map can't draw in this browser (MapAssets emits `unavailable`).
const mapFailed = ref(false)
const hasMap = computed(() => !!useRuntimeConfig().public.mapbox?.accessToken && !mapFailed.value)
const { data: projects, status } = await useFetch<Project[]>('/api/projects', { default: () => [] })

const category = useQueryParam('category')
const county = useQueryParam('county')
const year = useQueryParam('year')
const q = useQueryParam('q')

const countiesOf = (project: Project) =>
  project.counties.map((c) => c.counties_id?.county).filter((c): c is string => !!c)

function matches(project: Project, ignore?: 'category') {
  if (ignore !== 'category' && category.value && project.category !== category.value) return false
  if (county.value && !countiesOf(project).includes(county.value)) return false
  if (year.value && project.year_awarded !== year.value) return false
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const text = [project.name, project.category, project.investor, project.sponsor, project.description]
    .join(' ')
    .toLowerCase()
  return words.every((word) => text.includes(word))
}

const shown = computed(() => projects.value.filter((p) => matches(p)))
const chips = computed(() =>
  PROJECT_COLORS.map(({ category: value, color }) => ({
    value,
    label: value,
    color,
    count: projects.value.filter((p) => p.category === value && matches(p, 'category')).length,
  })).filter((chip) => chip.count > 0 || chip.value === category.value),
)
const counties = computed(() =>
  [...new Set(projects.value.flatMap(countiesOf))].sort().map((value) => ({ value, label: `${value} County` })),
)
const years = computed(() =>
  [...new Set(projects.value.map((p) => p.year_awarded).filter((y): y is string => !!y))]
    .sort()
    .reverse()
    .map((value) => ({ value })),
)
const active = computed(() => !!(category.value || county.value || year.value || q.value))
function clear() {
  category.value = county.value = year.value = q.value = ''
}

const PAGE = 12
const visible = ref(PAGE)
watch(shown, () => (visible.value = PAGE))
const listed = computed(() => shown.value.slice(0, visible.value))

// A dot on the map opens its project: the card above the map, and the same project in the list below.
const selectedParam = useQueryParam('project')
const selectedId = computed<number | null>({
  get: () => Number(selectedParam.value) || null,
  set: (id) => (selectedParam.value = id ? String(id) : ''),
})
const selected = computed(() => shown.value.find((p) => p.id === selectedId.value) ?? null)
const located = computed(() => shown.value.filter((p) => p.location?.coordinates))
function showInList(project: Project) {
  const index = shown.value.findIndex((p) => p.id === project.id)
  if (index >= visible.value) visible.value = index + 1
  nextTick(() =>
    document.getElementById(`project-${project.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  )
}
const showMap = ref(false)
onMounted(() => {
  const run = () => (showMap.value = true)
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 800 })
  else setTimeout(run, 200)
})
</script>

<template>
  <div class="flex flex-col">
    <BlocksPageHero path="public-investments" question="What is being built with public money in the Southern Tier?" />

    <section class="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12" aria-label="Public investments">
      <div class="mb-5 flex flex-col gap-3">
        <div class="flex flex-col gap-3 md:flex-row">
          <FiltersSearch
            v-model="q"
            placeholder="Search projects, investors or sponsors"
            label="Search projects"
            class="flex-1"
          />
          <FiltersSelect
            v-model="county"
            label="County"
            all-label="All counties"
            icon="map-pinned"
            :options="counties"
            class="md:w-56"
          />
          <FiltersSelect
            v-model="year"
            label="Year awarded"
            all-label="Any year"
            icon="calendar"
            :options="years"
            class="md:w-44"
          />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <FiltersChips v-model="category" label="Category" all-label="All categories" :options="chips" />
          <AppButton v-if="active" variant="ghost" class="ml-auto" @click="clear">
            <Icon name="lucide:x" />
            Clear filters
          </AppButton>
        </div>
      </div>

      <p v-if="mapFailed" class="mb-6 flex items-center gap-2 text-sm text-ink-muted" role="status">
        <Icon name="lucide:map-pin-off" />
        The map couldn't load in this browser; every project is listed below.
      </p>
      <div
        v-if="hasMap"
        class="relative mb-8 h-[22rem] overflow-hidden rounded-[var(--radius-panel)] bg-surface-sunken md:h-[30rem]"
      >
        <ClientOnly>
          <LazyMapAssets
            v-if="showMap"
            :key="colorMode.value"
            v-model:selected="selectedId"
            map-id="investments-map"
            :items="located"
            :colors="PROJECT_COLORS"
            :fit="active"
            @unavailable="mapFailed = true"
          />
        </ClientOnly>
        <div v-if="!showMap" class="absolute inset-0 grid place-items-center text-sm text-ink-muted">
          <span class="flex items-center gap-2">
            <Icon name="lucide:map" />
            Loading the map…
          </span>
        </div>
        <div
          v-if="selected"
          class="card-surface absolute right-3 bottom-3 left-3 p-4 md:right-auto md:w-96"
          role="dialog"
          aria-label="Selected project"
        >
          <button
            type="button"
            class="absolute top-2 right-2 grid size-9 place-items-center rounded-full hover:bg-foreground/10"
            aria-label="Close"
            @click="selectedId = null"
          >
            <Icon name="lucide:x" />
          </button>
          <p class="flex items-center gap-2 pr-8 text-xs font-bold tracking-wide text-ink-muted uppercase">
            <span
              class="size-2.5 rounded-full"
              :style="{ background: projectColor(selected.category) }"
              aria-hidden="true"
            />
            {{ selected.category }}
          </p>
          <h3 class="mt-1 pr-8 text-lg leading-snug font-bold">{{ selected.name }}</h3>
          <p v-if="selected.total_amount_awarded" class="mt-1 text-sm text-ink-muted">
            ${{ selected.total_amount_awarded }} · {{ selected.year_awarded }}
          </p>
          <AppButton class="mt-3" variant="brand" @click="showInList(selected)">
            See the details
            <Icon name="lucide:arrow-down" />
          </AppButton>
        </div>
      </div>

      <p class="mb-4 text-sm text-ink-muted" aria-live="polite">
        {{ shown.length }} {{ shown.length === 1 ? 'project' : 'projects' }}
      </p>
      <div v-if="status === 'pending'" class="grid gap-4"><AppSkeleton v-for="n in 3" :key="n" shape="card" /></div>
      <div v-else-if="listed.length" class="flex flex-col gap-5">
        <ProjectsProjectCard
          v-for="project in listed"
          :key="project.id"
          :project="project"
          :selected="project.id === selectedId"
        />
        <AppButton v-if="shown.length > visible" class="self-center" @click="visible += PAGE">
          Show more ({{ shown.length - visible }} left)
        </AppButton>
      </div>
      <AppEmpty v-else icon="search-x" title="No projects match" description="Try a different county, year or search.">
        <AppButton @click="clear">Clear filters</AppButton>
      </AppEmpty>
    </section>

    <AppNextStep
      title="Looking for a place to invest or build?"
      description="Development-ready sites list their size, incentives and the local agency to call."
      :actions="[
        { label: 'See development opportunities', to: '/development-opportunities' },
        { label: 'See the industries', to: '/industries', variant: 'outline' },
      ]"
    />
  </div>
</template>
