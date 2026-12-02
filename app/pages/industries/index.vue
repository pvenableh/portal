<script setup>
const route = useRoute()

const { readItems } = useDirectusItems();


const industries = await readItems('industries', {
  fields: ['name,short_name,color,description,statistics.title,statistics.number,statistics.description,statistics.year,statistics.county.county'],
  filter: {
    status: {
      _eq: 'published',
    },
  },
});

const statistics = ref(industries.map(item => {
  const row = { industry: { name: item.name, color: item.color, description: item.description }, total: 0 };
  item.statistics.forEach(stat => {
    const number = parseFloat(stat.number); // Convert the number to a float
    if (!isNaN(number)) {
      row[stat.county.county] = number;
      row.total += number;
    } else {
      console.error(`Invalid number encountered: ${stat.number}`);
    }
  });
  return row;
}));

const columns = [
  {
    key: 'industry',
  }, {
    key: 'Broome',
    label: 'Broome',
    sortable: true
  }, {
    key: 'Chenango',
    label: 'Chenango',
    sortable: true
  }, {
    key: 'Cortland',
    label: 'Cortland',
    sortable: true
  },
  {
    key: 'Delaware',
    label: 'Delaware',
    sortable: true
  },
  {
    key: 'Otsego',
    label: 'Otsego',
    sortable: true
  },
  {
    key: 'Schoharie',
    label: 'Schoharie',
    sortable: true
  },
  {
    key: 'Tioga',
    label: 'Tioga',
    sortable: true
  },
  {
    key: 'Tompkins',
    label: 'Tompkins',
    sortable: true
  },
  {
    key: 'total',
    label: 'Total'
  }]



const highlightHighest = computed(() => {
  return statistics.value.map(row => {
    const rowCopy = { ...row };
    const counties = Object.keys(row).filter(key => key !== 'color' && key !== 'industry' && key !== 'total');
    let highestCounty = null;
    let highestNumber = -Infinity;

    counties.forEach(county => {
      if (row[county] > highestNumber) {
        highestNumber = row[county];
        highestCounty = county;
      }
    });

    if (highestCounty) {
      rowCopy.highestCounty = highestCounty;
    }

    return rowCopy;
  });
});

const formatNumber = number => {
  return new Intl.NumberFormat('en-US').format(number);
};

</script>
<template>
  <div class="relative mb-24 flex flex-col items-center justify-center industries">
    <BlocksPageHeader v-if="route.name" :path="route.name"></BlocksPageHeader>
    <div class="w-full flex items-center justify-center flex-col mt-8 xl:mt-20">
      <BlocksPageHeadingOne :title="(industries.length + 1) + ' Major Industries'" class="" />
      <div class="w-full flex items-center justify-center flex-col mt-6">
        <div class="w-full flex items-center justify-center flex-row flex-wrap px-8">
          <div v-for="item in industries" :key="item.id"
            class="rounded-full h-20 w-20 lg:h-28 lg:w-28 2xl:h-36 2xl:w-36 flex items-center justify-center xl:shadow-lg industry-circle mb-1 xl:mb-0 -ml-2 first:ml-0"
            :style="'background-color:' + item.color">

            <h2
              :class="item.color === '#00FFFF' || item.color === '#D3D7DF' || item.color === '#AEFF00' || item.color === '#F0FF1A' ? 'text-indigo-950' : 'text-white'">
              {{ item.name }}</h2>
          </div>
        </div>

      </div>
      <div class="w-full my-20 industries__statistics">
        <UTable :columns="columns" :rows="highlightHighest" class="">
          <template #color-data="{ row }">

          </template>
          <template #industry-data="{ row }" class="pl-4 relative">
            <div class="pl-4 relative">
              <span class="h-3 w-3 rounded-full absolute -left-2" :style="'background:' + row.industry.color"></span>
              <h3 class="uppercase">{{
      row.industry.name }}
              </h3>
              <p class="text-gray-500 mt-2 text-[9px]" v-if="row.industry.description"><span class="block text-sky-400">
                  <UTooltip text="NAICS Codes from census.gov">
                    <UIcon name="i-heroicons-information-circle" />
                    SECTOR(S):
                  </UTooltip>
                </span><span class="opacity-75">{{ row.industry.description
                  }}</span></p>
            </div>
          </template>
          <template
            v-for="county in ['Broome', 'Chenango', 'Cortland', 'Delaware', 'Otsego', 'Schoharie', 'Tioga', 'Tompkins']"
            #[`${county}-data`]="{ row }">
            <span :class="{ 'highlight-highest': row.highestCounty === county }">{{ row[county] !== undefined ?
      formatNumber(row[county]) : '-' }}</span>
          </template>
          <template #total-data="{ row }">
            <span>{{ formatNumber(row.total) }}</span>
          </template>
        </UTable>

      </div>
    </div>
  </div>
</template>
<style>
.industries {
  .industry-circle {
    @apply shadow-lg;

    h2 {
      line-height: 1.1em;
      /* text-shadow: 0px 2px 5px rgba(0, 0, 0, 0.25); */
      font-size: 9px;
      @apply uppercase text-center font-bold px-2;

      @media (min-width: theme('screens.lg')) {
        font-size: 12px;
      }

      @media (min-width: theme('screens.2xl')) {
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
