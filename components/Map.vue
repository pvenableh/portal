<script setup>
const props = defineProps({
  items: {
    type: Array,
    default: [],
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

const selectedCategory = ref(Object.keys(categories.value)[0])

const markers = ref([])

// const selectedCategory = computed(() => {
//   return Object.keys(categories.value)[0]
// })
markers.value = props.items.filter(
  (item) => item.location && item.location.coordinates
)

function selectCategory(category) {
  selectedCategory.value = category
  markers.value = categories.value[category]
}

// onMounted(() => {
//   selectedCategory.value = Object.keys(categories.value)[0]
//   markers.value = props.items.filter(
//     (item) => item.location && item.location.coordinates
//   )
// })

// const markers = computed(() => {
//   return props.items.filter(
//     (item) => item.location && item.location.coordinates
//   )
// })
// const map = ref(null)

// function onMapLoad(event) {
//   map.value = event.map
// }

// function addMarker(lngLat) {
//   const newMarker = new mapboxgl.Marker().setLngLat(lngLat).addTo(map.value)
// }

// function onMapClick(event) {
//   const coordinates = [event.lngLat.lng, event.lngLat.lat]
//   addMarker(coordinates)
// }
</script>
<template>
  <div class="relative map-stats">
    <MapboxMap
      map-id="map-stats__map"
      :options="{
        style: 'mapbox://styles/mapbox/light-v11', // style URL ,
        center: [-75.6558747, 42.4673604], // starting position
        zoom: 8, // starting zoom
      }"
    >
      <MapMarker
        v-for="marker in items"
        :key="marker.id"
        :marker-id="'marker-' + marker.id"
        :item="marker"
        :options="{
          color: '#ff0000',
          lnglat: marker.location.coordinates,
        }"
        marker-class="custom-marker"
        :lnglat="marker.location.coordinates"
      >
      </MapMarker>
      <!-- <MapboxDefaultMarker
        v-for="marker in items"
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
            <span class="font-body opacity-50">Project:</span> {{ marker.name }}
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

      <!-- <MapboxLayer
        :layer="{
          source: 'ST8',
          id: 'geojson-layer',
          type: 'fill',

          paint: { 'fill-color': 'rgb(0,255,255)', 'fill-opacity': 0.5 },
        }"
      /> -->

      <MapboxGeolocateControl position="top-right" />
    </MapboxMap>
    <div
      v-if="items.length"
      style="z-index: 10"
      class="absolute left-[10px] top-[30px] map-stats__directory"
    >
      <h3
        v-for="(category, index) in categories"
        :key="index"
        class="uppercase tracking-wide font-bold cursor-pointer mb-6"
        @click="selectCategory(category)"
      >
        <span class="font-bold p-2" style="background: var(--cyan2)">{{
          category.length
        }}</span>
        {{ category[0].category }}
      </h3>
    </div>
  </div>
</template>
<style scoped>
.custom-marker {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  cursor: pointer;
  /* background-color: var(--grey); */
}
.map-stats {
  width: 100%;
  height: 500px;
  &___directory {
    z-index: 10;
    height: 100%;
    z-index: 10;
    @apply absolute left-[10px] top-[10px];
    h3 {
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
  }
  #map-stats__map {
    width: 100%;
    height: 500px;
    z-index: 5;
    @apply absolute left-0 top-0;
  }
}
</style>
