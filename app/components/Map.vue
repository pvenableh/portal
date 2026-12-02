<script setup lang="ts">
import type { Project } from '#shared/directus/schema'
import type { MapColor } from '#shared/types/portal'

const props = withDefaults(defineProps<{ items?: Project[]; colors?: MapColor[]; collection?: string }>(), {
  items: () => [],
  colors: () => [],
  collection: '',
})

const findColorForCategory = (category: string | null) =>
  props.colors.find((c) => c.category === category)?.color ?? null

const categories = computed(() =>
  props.items.reduce<Record<string, { items: Project[]; color: string | null }>>((accumulator, item) => {
    const key = String(item.category)
    const bucket = (accumulator[key] ??= { items: [], color: findColorForCategory(item.category) })
    bucket.items.push(item)
    return accumulator
  }, {}),
)

const selectedCategory = ref('')
const selectedStatus = ref('active')
const markers = ref<Project[]>(props.items.filter((item) => item.location?.coordinates))

function selectCategory(category: { items: Project[] }) {
  selectedCategory.value = category.items[0]!.category ?? ''
  markers.value = category.items.filter((item) => item.location?.coordinates)
}

function clearCategory() {
  selectedCategory.value = ''
  markers.value = props.items.filter((item) => item.location?.coordinates)
}

const sumAwarded = (rows: Project[]) =>
  rows.reduce(
    (acc, item) => acc + (item.total_amount_awarded ? parseInt(item.total_amount_awarded.replace(/,/g, ''), 10) : 0),
    0,
  )

const amountAwarded = computed(() => sumAwarded(props.items))
const amountAwardedCategory = computed(() => sumAwarded(filteredMarkers.value))

function filterByStatus(status: string) {
  selectedStatus.value = status
}

const filteredMarkers = computed(() => {
  let filtered = markers.value
  if (selectedStatus.value !== 'all') filtered = filtered.filter((marker) => marker.status === selectedStatus.value)
  if (selectedCategory.value !== '') filtered = filtered.filter((marker) => marker.category === selectedCategory.value)
  return filtered
})

const isMapLoaded = ref(false)

const { width } = useWindowSize()
const zoomLevel = computed(() => {
  if (width.value >= 1500) return 8
  if (width.value >= 768) return 7
  return 6
})

const onMapLoad = () => {
  isMapLoaded.value = true
}
</script>
<template>
  <div class="relative overflow-hidden map-box">
    <h2
      v-if="amountAwarded && filteredMarkers.length > 0"
      class="w-full max-w-96 mx-auto text-center uppercase my-4"
      style="font-size: 11px"
    >
      <span v-if="selectedCategory || selectedStatus !== 'all'">
        <span class="font-bold">${{ amountAwardedCategory.toLocaleString() }}</span>
      </span>
      <span v-else class="font-bold">${{ amountAwarded.toLocaleString() }} Total</span>
      Awarded
      <span v-if="selectedCategory || selectedStatus !== 'all'">
        for

        <span class="font-bold">
          {{ filteredMarkers.length }}
          <span v-if="selectedStatus !== 'all'" class="inline-block">{{ selectedStatus }}</span>
          {{ selectedCategory }}
        </span>
        {{ collection }}
      </span>
    </h2>
    <h2 v-else class="w-full max-w-96 mx-auto text-center uppercase my-4 font-bold" style="font-size: 11px">
      No Results
    </h2>
    <MapboxMap
      map-id="map-stats__map-1"
      :options="{
        style: 'mapbox://styles/mapbox/light-v11',
        center: [-75.8667233, 42.3673604],
        zoom: zoomLevel,
      }"
      @load="onMapLoad"
    >
      <MapMarker v-for="marker in filteredMarkers" :key="marker.id" :marker-id="'marker-' + marker.id" :item="marker" />

      <MapboxSource
        v-if="isMapLoaded"
        source-id="ST82"
        :source="{
          type: 'geojson',
          data: '/json/southerntier8.geojson',
        }"
      />
      <MapboxLayer
        v-if="isMapLoaded"
        :layer="{
          source: 'ST82',
          id: 'geojson-layer-2',
          type: 'line',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: { 'line-color': 'rgb(0,255,255)', 'line-width': 2 },
        }"
      />

      <MapboxGeolocateControl position="top-right" />
    </MapboxMap>
    <div
      v-if="items.length"
      style="z-index: 10"
      class="xl:absolute xl:left-[0px] xl:top-[60px] pl-[10px] xl:pt-[60px] xl:h-full xl:backdrop-blur-md flex-row flex-wrap xl:flex-col flex xl:pr-[20px] shadow-lg border-r map-stats__directory"
    >
      <div class="flex flex-row w-full mb-2 xl:mb-6">
        <AppButton
          :class="[
            'hover:bg-[var(--cyan2)] hover:text-gray-400 text-xs mr-1',
            { 'bg-gray-400 text-white': selectedStatus === 'active' },
          ]"
          @click="filterByStatus('active')"
        >
          Active
        </AppButton>
        <AppButton
          :class="[
            'hover:bg-[var(--cyan2)] hover:text-gray-400 text-xs mr-1',
            { 'bg-gray-400 text-white': selectedStatus === 'completed' },
          ]"
          @click="filterByStatus('completed')"
        >
          Completed
        </AppButton>
        <AppButton
          :class="[
            'hover:bg-[var(--cyan2)] hover:text-gray-400 text-xs mr-1',
            { 'bg-gray-400 text-white': selectedStatus === 'pending' },
          ]"
          @click="filterByStatus('pending')"
        >
          Pending
        </AppButton>
      </div>
      <h3
        v-for="(category, index) in categories"
        :key="index"
        class="uppercase tracking-wide font-bold cursor-pointer mb-1 lg:mb-3 text-[12px]"
        :class="{
          'text-[var(--red)]': selectedCategory === category.items[0]?.category,
        }"
        @click="selectCategory(category)"
      >
        <span class="font-bold p-2 hidden" style="background: var(--cyan2)">{{ category.items.length }}</span>
        {{ category.items[0]?.category }}

        <span class="h-2 w-2 mr-3 rounded-full inline-block" :style="'background-color: ' + category.color"></span>
      </h3>
      <div class="flex w-full flex-row flex-wrap mb-6 mt-2 sm:mt-3 xl:mb-0 xl:max-w-96">
        <h5 class="w-full uppercase text-xs tracking-wide">
          Showing
          <span class="font-bold">
            {{ filteredMarkers.length }}
            <span v-if="selectedStatus !== 'all'" class="inline-block mr-1 cyan-txt">{{ selectedStatus }}</span>
            <span v-if="selectedCategory">{{ selectedCategory }}</span>
          </span>
          {{ collection }}.
        </h5>
        <AppButton v-if="selectedCategory" class="inline-flex text-xs mt-4" @click="clearCategory">
          Clear Selected Category
        </AppButton>
      </div>
    </div>
  </div>
</template>
<style>
@reference "~/assets/css/main.css";

.map-box {
  width: 100%;
  min-height: 650px;

  &___directory {
    z-index: 10;
    height: 100%;
    z-index: 10;
    @apply xl:absolute xl:left-[10px] xl:top-[40px];

    &-item {
      font-size: 13px;
      @apply uppercase mr-6 pr-6 mb-6;

      @media (min-width: 48rem) {
        font-size: 22px;
      }

      span {
        background: var(--cyan2);
        @apply p-2;
      }
    }

    &-item.active {
      @apply opacity-75;
    }
  }

  .clear-btn {
    font-size: 10px;
    background: #eeeeee;
    z-index: 10;
    @apply inline-block uppercase font-bold leading-4 rounded shadow px-2 my-2 cursor-pointer;
  }

  #map-stats__map-1 {
    width: 100%;

    z-index: 5;
    @apply absolute lg:left-0 top-[200px] md:top-[160px] xl:top-[60px] border-t border-b;

    @media (min-width: 48rem) {
      /* height: 500px; */
    }
  }
}
</style>
