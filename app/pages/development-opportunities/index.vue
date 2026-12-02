<script setup lang="ts">
import type { DevelopmentOpportunity } from '#shared/directus/rows'

useHead({ title: 'Development opportunities' })
useSeoMeta({
  description: 'Sites and projects across the Southern Tier that are ready for investment and development.',
})

const { data: properties, status } = await useFetch<DevelopmentOpportunity[]>('/api/opportunities', {
  default: () => [],
})

const type = useQueryParam('type')
const county = useQueryParam('county')
const q = useQueryParam('q')

const countiesOf = (p: DevelopmentOpportunity) =>
  p.counties.map((c) => c.counties_id?.county).filter((c): c is string => !!c)

const shown = computed(() => {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
  return properties.value.filter((p) => {
    if (type.value && p.type !== type.value) return false
    if (county.value && !countiesOf(p).includes(county.value)) return false
    const text = [p.title, p.city, p.sponsor, p.type, stripHTML(p.description)].join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  })
})
const types = computed(() =>
  [...new Set(properties.value.map((p) => p.type).filter((t): t is string => !!t))].sort().map((value) => ({
    value,
    label: value,
    count: properties.value.filter((p) => p.type === value).length,
  })),
)
const counties = computed(() =>
  [...new Set(properties.value.flatMap(countiesOf))].sort().map((value) => ({ value, label: `${value} County` })),
)
const active = computed(() => !!(type.value || county.value || q.value))
function clear() {
  type.value = county.value = q.value = ''
}
</script>

<template>
  <div class="flex flex-col">
    <BlocksPageHero path="development-opportunities" question="Where can I build or invest in the Southern Tier?" />

    <section class="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12" aria-label="Development opportunities">
      <div class="mb-6 flex flex-col gap-3">
        <div class="flex flex-col gap-3 md:flex-row">
          <FiltersSearch
            v-model="q"
            placeholder="Search sites, towns or sponsors"
            label="Search opportunities"
            class="flex-1"
          />
          <FiltersSelect
            v-model="county"
            label="County"
            all-label="All counties"
            icon="map-pinned"
            :options="counties"
            class="md:w-60"
          />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <FiltersChips v-model="type" label="Type of opportunity" all-label="All types" :options="types" />
          <AppButton v-if="active" variant="ghost" class="ml-auto" @click="clear">
            <Icon name="lucide:x" />
            Clear filters
          </AppButton>
        </div>
      </div>

      <div v-if="status === 'pending'" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AppSkeleton v-for="n in 6" :key="n" shape="card" />
      </div>
      <template v-else-if="shown.length">
        <p class="mb-4 text-sm text-ink-muted" aria-live="polite">
          {{ shown.length }} {{ shown.length === 1 ? 'opportunity' : 'opportunities' }}
        </p>
        <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="property in shown" :key="property.id"><CardsPropertyCard :property="property" /></li>
        </ul>
      </template>
      <AppEmpty v-else icon="building-2" title="No opportunities match" description="Try a different type or county.">
        <AppButton @click="clear">Clear filters</AppButton>
      </AppEmpty>
    </section>

    <AppNextStep
      title="Not seeing the right site?"
      description="Our partner organizations know sites that are not listed yet. Tell them what you need."
      :actions="[
        { label: 'Find a partner', to: '/partners' },
        { label: 'See public investments', to: '/public-investments', variant: 'outline' },
      ]"
    />
  </div>
</template>
