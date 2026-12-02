<script setup lang="ts">
import type { Industry } from '#shared/directus/schema'
import type { StatisticsRow } from '#shared/types/portal'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '~/components/ui/tooltip'

const route = useRoute()

const { data: industries } = await useFetch<Industry[]>('/api/industries', { default: () => [] })

const COUNTIES = ['Broome', 'Chenango', 'Cortland', 'Delaware', 'Otsego', 'Schoharie', 'Tioga', 'Tompkins']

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

// Click a county heading to sort by it: first descending, then ascending, then back to the data's own order.
const sortKey = ref<string | null>(null)
const sortDirection = ref<'asc' | 'desc'>('desc')

function sortBy(county: string) {
  if (sortKey.value !== county) {
    sortKey.value = county
    sortDirection.value = 'desc'
  } else if (sortDirection.value === 'desc') {
    sortDirection.value = 'asc'
  } else {
    sortKey.value = null
  }
}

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
  const key = sortKey.value
  if (!key) return withHighest
  const direction = sortDirection.value === 'asc' ? 1 : -1
  return [...withHighest].sort((a, b) => ((a[key] ?? -Infinity) - (b[key] ?? -Infinity)) * direction)
})

const formatNumber = (number: number) => new Intl.NumberFormat('en-US').format(number)

const darkText = ['#00FFFF', '#D3D7DF', '#AEFF00', '#F0FF1A']
</script>
<template>
  <div class="relative mb-24 flex flex-col items-center justify-center industries">
    <BlocksPageHeader v-if="route.name" :path="String(route.name)"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col mt-8 xl:mt-20">
      <BlocksPageHeadingOne :title="industries.length + 1 + ' Major Industries'" class="" />
      <div class="w-full flex items-center justify-center flex-col mt-6">
        <div class="w-full flex items-center justify-center flex-row flex-wrap px-8">
          <div
            v-for="item in industries"
            :key="item.id"
            class="rounded-full h-20 w-20 lg:h-28 lg:w-28 2xl:h-36 2xl:w-36 flex items-center justify-center xl:shadow-lg industry-circle mb-1 xl:mb-0 -ml-2 first:ml-0"
            :style="{ backgroundColor: item.color ?? undefined }"
          >
            <h2 :class="item.color && darkText.includes(item.color) ? 'text-indigo-950' : 'text-white'">
              {{ item.name }}
            </h2>
          </div>
        </div>
      </div>
      <div class="w-full my-20 industries__statistics">
        <TooltipProvider>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Industry</TableHead>
                <TableHead
                  v-for="county in COUNTIES"
                  :key="county"
                  :aria-sort="sortKey === county ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'"
                >
                  <button type="button" class="inline-flex items-center gap-1 uppercase" @click="sortBy(county)">
                    {{ county }}
                    <Icon
                      :name="
                        sortKey === county
                          ? sortDirection === 'asc'
                            ? 'lucide:arrow-up'
                            : 'lucide:arrow-down'
                          : 'lucide:chevrons-up-down'
                      "
                      class="size-3 opacity-60"
                    />
                  </button>
                </TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="row in rows" :key="row.industry.name">
                <TableCell>
                  <div class="pl-4 relative">
                    <span
                      class="h-3 w-3 rounded-full absolute -left-2"
                      :style="{ background: row.industry.color ?? undefined }"
                    ></span>
                    <h3 class="uppercase">{{ row.industry.name }}</h3>
                    <p v-if="row.industry.description" class="text-gray-500 mt-2 text-[9px]">
                      <span class="block text-sky-400">
                        <Tooltip>
                          <TooltipTrigger as-child>
                            <span>
                              <Icon name="lucide:info" />
                              SECTOR(S):
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>NAICS Codes from census.gov</TooltipContent>
                        </Tooltip>
                      </span>
                      <span class="opacity-75">{{ row.industry.description }}</span>
                    </p>
                  </div>
                </TableCell>
                <TableCell v-for="county in COUNTIES" :key="county">
                  <span :class="{ 'highlight-highest': row.highestCounty === county }">
                    {{ row[county] !== undefined ? formatNumber(row[county]) : '-' }}
                  </span>
                </TableCell>
                <TableCell>
                  <span>{{ formatNumber(row.total) }}</span>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TooltipProvider>
      </div>
    </div>
  </div>
</template>
<style>
@reference "~/assets/css/main.css";

.industries {
  .industry-circle {
    @apply shadow-lg;

    h2 {
      line-height: 1.1em;
      /* text-shadow: 0px 2px 5px rgba(0, 0, 0, 0.25); */
      font-size: 9px;
      @apply uppercase text-center font-bold px-2;

      @media (min-width: 64rem) {
        font-size: 12px;
      }

      @media (min-width: 96rem) {
        font-size: 14px;
      }
    }
  }

  &__statistics {
    table {
      th,
      th button {
        @apply uppercase text-[10px] tracking-wider font-bold;

        span.h-5 {
          transform: scale(0.65);
        }
      }

      td {
        @apply text-[10px] leading-3 tracking-wide font-bold max-w-60 whitespace-break-spaces;
      }

      .highlight-highest {
        @apply bg-yellow-200;
      }
    }
  }
}
</style>
