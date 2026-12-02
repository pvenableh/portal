<script setup lang="ts">
import type { Industry } from '#shared/directus/rows'
import type { StatisticsRow } from '#shared/types/portal'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '~/components/ui/tooltip'

useHead({ title: 'Industries' })
useSeoMeta({ description: 'Jobs by industry in each of the eight Southern Tier counties.' })

const { data: industries, status } = await useFetch<Industry[]>('/api/industries', { default: () => [] })

const COUNTIES = ['Broome', 'Chenango', 'Cortland', 'Delaware', 'Otsego', 'Schoharie', 'Tioga', 'Tompkins']

// ?sort=Tioga&dir=asc  sorts by a county (or "total"); ?industry=Agriculture shows one industry. Both survive a reload.
const sortKey = useQueryParam('sort')
const sortDirection = useQueryParam('dir', 'desc')
const industry = useQueryParam('industry')

const statistics = computed<StatisticsRow[]>(() =>
  industries.value.map((item) => {
    const row: StatisticsRow = {
      industry: { name: item.name, color: item.color, description: item.description },
      total: 0,
    }
    for (const stat of item.statistics) {
      const number = parseFloat(String(stat.number))
      if (!isNaN(number) && stat.county) {
        row[stat.county.county] = number
        row.total += number
      }
    }
    return row
  }),
)

// Click a heading to sort: first descending, then ascending, then back to the data's own order.
function sortBy(key: string) {
  if (sortKey.value !== key) {
    sortDirection.value = 'desc'
    sortKey.value = key
  } else if (sortDirection.value === 'desc') {
    sortDirection.value = 'asc'
  } else {
    sortKey.value = ''
    sortDirection.value = 'desc'
  }
}
const countyFocus = computed({
  get: () => (COUNTIES.includes(sortKey.value) ? sortKey.value : ''),
  set(value: string) {
    sortDirection.value = 'desc'
    sortKey.value = value
  },
})

const rows = computed(() => {
  const withHighest: StatisticsRow[] = statistics.value.map((row) => {
    let highestCounty: string | undefined
    let highestNumber = -Infinity
    for (const county of COUNTIES) {
      const value = row[county]
      if (typeof value === 'number' && value > highestNumber) {
        highestNumber = value
        highestCounty = county
      }
    }
    return { ...row, highestCounty }
  })
  const picked = industry.value ? withHighest.filter((row) => row.industry.name === industry.value) : withHighest
  const key = sortKey.value
  if (!key || (key !== 'total' && !COUNTIES.includes(key))) return picked
  const direction = sortDirection.value === 'asc' ? 1 : -1
  return [...picked].sort((a, b) => ((a[key] ?? -Infinity) - (b[key] ?? -Infinity)) * direction)
})

const biggestInFocus = computed(() => {
  const county = countyFocus.value
  if (!county) return null
  const best = [...statistics.value].sort((a, b) => (b[county] ?? -1) - (a[county] ?? -1))[0]
  return best && typeof best[county] === 'number'
    ? { county, name: best.industry.name, jobs: best[county] as number }
    : null
})

const pickedRow = computed(() =>
  industry.value ? statistics.value.find((row) => row.industry.name === industry.value) : null,
)

const formatNumber = (number: number) => new Intl.NumberFormat('en-US').format(number)
// Label colour for an industry's bubble: white or navy, whichever reads better on the colour staff chose (WCAG ratio).
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const NAVY_LUMINANCE = luminance('#011529')
function textClass(color: string | null) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return 'text-white'
  const l = luminance(color)
  return (l + 0.05) / (NAVY_LUMINANCE + 0.05) > 1.05 / (l + 0.05) ? 'text-brand-navy' : 'text-white'
}
const ariaSort = (key: string) =>
  sortKey.value === key ? (sortDirection.value === 'asc' ? 'ascending' : 'descending') : 'none'
const sortIcon = (key: string) =>
  sortKey.value === key
    ? sortDirection.value === 'asc'
      ? 'lucide:arrow-up'
      : 'lucide:arrow-down'
    : 'lucide:chevrons-up-down'
const active = computed(() => !!(industry.value || sortKey.value))
function clear() {
  industry.value = ''
  sortKey.value = ''
  sortDirection.value = 'desc'
}
</script>

<template>
  <div class="flex flex-col">
    <BlocksPageHero path="industries" question="Which industries power the Southern Tier, county by county?" />

    <section class="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12" aria-labelledby="industries-heading">
      <p class="eyebrow text-accent-ink">{{ industries.length + 1 }} major industries</p>
      <h2 id="industries-heading" class="mb-5 font-regular text-2xl md:text-4xl">
        Pick an industry, or compare counties
      </h2>

      <div
        class="-mx-4 mb-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0"
        role="group"
        aria-label="Industries"
      >
        <button
          v-for="item in industries"
          :key="item.id"
          type="button"
          class="ios-press grid size-24 shrink-0 snap-start place-items-center rounded-full p-2 text-center text-[0.7rem] leading-tight font-bold uppercase shadow-sm ring-offset-2 ring-offset-surface md:size-28"
          :class="[
            industry === item.name ? 'ring-4 ring-brand-navy dark:ring-brand-aqua' : industry ? 'opacity-45' : '',
            textClass(item.color),
          ]"
          :style="{ backgroundColor: item.color ?? undefined }"
          :aria-pressed="industry === item.name"
          @click="industry = industry === item.name ? '' : item.name"
        >
          {{ item.name }}
        </button>
      </div>

      <div class="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <FiltersSelect
          v-model="countyFocus"
          label="Rank industries in a county"
          all-label="Rank by county…"
          icon="map-pinned"
          :options="COUNTIES.map((value) => ({ value, label: `${value} County` }))"
          class="md:w-72"
        />
        <AppButton v-if="active" variant="ghost" @click="clear">
          <Icon name="lucide:x" />
          Clear
        </AppButton>
      </div>

      <p v-if="biggestInFocus" class="card-surface mb-4 p-4" aria-live="polite">
        The largest industry in
        <strong>{{ biggestInFocus.county }} County</strong>
        is
        <strong>{{ biggestInFocus.name }}</strong>
        with {{ formatNumber(biggestInFocus.jobs) }} jobs.
      </p>

      <div v-if="pickedRow?.industry.description" class="card-surface mb-4 p-4 text-sm sm:hidden">
        <p class="eyebrow mb-1 text-accent-ink">Sectors</p>
        {{ pickedRow.industry.description }}
      </div>

      <div v-if="status === 'pending'"><AppSkeleton :lines="6" /></div>
      <div v-else-if="rows.length" class="card-surface overflow-hidden">
        <TooltipProvider>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead class="sticky left-0 z-10 min-w-36 bg-surface-raised sm:min-w-48">Industry</TableHead>
                <TableHead v-for="county in COUNTIES" :key="county" :aria-sort="ariaSort(county)">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 text-[0.7rem] font-bold tracking-wider uppercase"
                    @click="sortBy(county)"
                  >
                    {{ county }}
                    <Icon :name="sortIcon(county)" class="size-3 opacity-60" />
                  </button>
                </TableHead>
                <TableHead :aria-sort="ariaSort('total')">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 text-[0.7rem] font-bold tracking-wider uppercase"
                    @click="sortBy('total')"
                  >
                    Total
                    <Icon :name="sortIcon('total')" class="size-3 opacity-60" />
                  </button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="row in rows" :key="row.industry.name">
                <TableCell
                  class="sticky left-0 z-10 min-w-36 bg-surface-raised align-top whitespace-normal sm:min-w-48"
                >
                  <div class="flex items-start gap-2">
                    <span
                      class="mt-1 size-3 shrink-0 rounded-full"
                      :style="{ background: row.industry.color ?? undefined }"
                    />
                    <div>
                      <h3 class="text-xs font-bold tracking-wide uppercase">{{ row.industry.name }}</h3>
                      <p v-if="row.industry.description" class="mt-1 hidden text-xs text-ink-muted sm:block">
                        <Tooltip>
                          <TooltipTrigger as-child>
                            <span class="mr-1 inline-flex items-center gap-1 font-bold text-accent-ink">
                              <Icon name="lucide:info" class="size-3" />
                              Sectors:
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>NAICS codes from census.gov</TooltipContent>
                        </Tooltip>
                        {{ row.industry.description }}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell v-for="county in COUNTIES" :key="county" class="text-xs font-bold tabular-nums">
                  <span :class="row.highestCounty === county ? 'rounded bg-brand-aqua/30 px-1.5 py-0.5' : ''">
                    {{ row[county] !== undefined ? formatNumber(row[county]) : '-' }}
                  </span>
                </TableCell>
                <TableCell class="text-xs font-bold tabular-nums">{{ formatNumber(row.total) }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TooltipProvider>
      </div>
      <AppEmpty v-else icon="chart-column" title="No numbers for that industry yet" description="Try another industry.">
        <AppButton @click="clear">Show all industries</AppButton>
      </AppEmpty>
      <p class="mt-3 text-xs text-ink-muted">
        Numbers are jobs per county. The highlighted number is each industry's strongest county.
      </p>
    </section>

    <AppNextStep
      title="See where these industries are investing."
      description="Public investments and development-ready sites show the projects that are growing the numbers above."
      :actions="[
        { label: 'See public investments', to: '/public-investments' },
        { label: 'Find a site', to: '/development-opportunities', variant: 'outline' },
      ]"
    />
  </div>
</template>
