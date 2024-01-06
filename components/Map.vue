<script setup>
const props = defineProps({
  items: {
    type: Array,
    default: [],
  },
  collection: {
    type: String,
    default: '',
  },
})

const categories = computed(() => {
  return props.items.reduce((accumulator, item) => {
    const category = item.category
    if (!accumulator[category]) {
      accumulator[category] = []
    }
    accumulator[category].push(item)
    return accumulator
  }, {})
})

const selectedCategory = ref('')

const markers = ref([])

markers.value = props.items.filter(
  (item) => item.location && item.location.coordinates
)

function selectCategory(category) {
  console.log(category[0].category)
  selectedCategory.value = category[0].category
  markers.value = category.filter(
    (item) => item.location && item.location.coordinates
  )
}
const amountAwarded = computed(() => {
  return props.items.reduce((acc, item) => {
    if (!item.total_amount_awarded) {
      return acc
    } else {
      const amount = parseInt(item.total_amount_awarded.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
const amountAwardedCategory = computed(() => {
  return markers.value.reduce((acc, item) => {
    if (!item.total_amount_awarded) {
      return acc
    } else {
      const amount = parseInt(item.total_amount_awarded.replace(/,/g, ''), 10)
      return acc + amount
    }
  }, 0)
})
</script>
<template>
  <div class="relative map-stats">
    <h2
      v-if="amountAwarded"
      class="w-full text-center uppercase my-4"
      style="font-size: 11px"
    >
      <span v-if="selectedCategory"
        ><span class="font-bold"
          >${{ amountAwardedCategory.toLocaleString() }}</span
        >
        out of </span
      ><span class="font-bold">${{ amountAwarded.toLocaleString() }}</span>
      Total Awarded
      <span v-if="selectedCategory"
        >for
        <span class="font-bold"
          >{{ markers.length }} {{ selectedCategory }}</span
        >
        {{ collection }}</span
      >
    </h2>
    <MapboxMap
      map-id="map-stats__map"
      :options="{
        style: 'mapbox://styles/mapbox/light-v11', // style URL ,
        center: [-75.6558747, 42.4673604], // starting position
        zoom: 8, // starting zoom
      }"
    >
      <MapMarker
        v-for="marker in markers"
        :key="marker.id"
        :marker-id="'marker-' + marker.id"
        :item="marker"
        :options="{
          color: '#ff0000',
          lnglat: marker.location.coordinates,
        }"
        marker-class="custom-marker"
        :lnglat="marker.location.coordinates"
        ><MapPopup
          :popup-id="'popup-' + marker.id"
          :lnglat="marker.location.coordinates"
        >
          <h1 class="uppercase font-bold leading-4">
            <span class="font-body opacity-50">Project:</span>
            {{ marker.name }}
          </h1>
          <h4
            class="uppercase font-bold text-xs leading-4"
            style="font-size: 8px"
          >
            <span class="font-body opacity-50">Sponsor:</span>
            {{ marker.sponsor }}
          </h4>
          <h5 v-for="(county, index) in marker.counties" :key="index">
            {{ county.county }}
          </h5>
        </MapPopup>
      </MapMarker>

      <!-- <MapboxDefaultMarker
        v-for="marker in markers"
        :key="marker.id"
        :marker-id="'marker-' + marker.id"
        marker-class="custom-marker"
        :options="{
          color: '#ff0000',
        }"
        :lnglat="marker.location.coordinates"
      >
        <MapboxDefaultPopup
          :popup-id="'popup-' + marker.id"
          :lnglat="marker.location.coordinates"
        >
          <h1 class="uppercase font-bold leading-4">
            <span class="font-body opacity-50">Project:</span>
            {{ marker.name }}
          </h1>
          <h4
            class="uppercase font-bold text-xs leading-4"
            style="font-size: 8px"
          >
            <span class="font-body opacity-50">Sponsor:</span>
            {{ marker.sponsor }}
          </h4>
        </MapboxDefaultPopup>
      </MapboxDefaultMarker> -->

      <MapboxSource
        source-id="ST8"
        :source="{
          type: 'geojson',
          data: '/json/southerntier8.geojson',
        }"
      />
      <MapboxLayer
        :layer="{
          source: 'ST8',
          id: 'geojson-layer',
          type: 'line',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: { 'line-color': 'rgb(0,255,255)', 'line-width': 3 },
        }"
      />
      <MapboxGeolocateControl position="top-right" />
    </MapboxMap>
    <div
      v-if="items.length"
      style="z-index: 10"
      class="absolute left-[10px] top-[60px] map-stats__directory"
    >
      <h3
        v-for="(category, index) in categories"
        :key="index"
        class="uppercase tracking-wide font-bold cursor-pointer mb-6 map-stats__directory-item"
        :class="{
          'text-[var(--red)]': selectedCategory === category[0].category,
        }"
        @click="selectCategory(category)"
      >
        <span class="font-bold p-2" style="background: var(--cyan2)">{{
          category.length
        }}</span>
        {{ category[0].category }}
      </h3>
      <h5 class="uppercase text-xs tracking-wide">
        Showing
        <span class="font-bold">
          {{ markers.length }}
          <span v-if="selectedCategory">{{ selectedCategory }}</span></span
        >
        {{ collection }}.
      </h5>
    </div>
    <div class=""></div>
  </div>
</template>
<style>
.map-stats {
  width: 100%;
  height: 540px;
  /* @apply overflow-hidden; */
  &___directory {
    z-index: 10;
    height: 100%;
    z-index: 10;
    @apply absolute left-[10px] top-[40px];
    &-item {
      font-size: 13px;
      @apply uppercase mr-6 pr-6 mb-6;
      @media (min-width: theme('screens.md')) {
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
  #map-stats__map {
    width: 100%;
    height: 500px;
    z-index: 5;
    @apply absolute left-0 top-[40px];
  }
}
</style>
