<script setup>
const props = defineProps({
  items: {
    type: Array,
    default: [],
  },
  colors: {
    type: Array,
    default: [],
  },
  collection: {
    type: String,
    default: '',
  },
})

const findColorForCategory = (category) => {
  let colorObj = props.colors.find(
    (colorItem) => colorItem.category === category
  )
  return colorObj ? colorObj.color : null
}

const categories = computed(() => {
  return props.items.reduce((accumulator, item) => {
    const category = item.category
    if (!accumulator[category]) {
      accumulator[category] = {
        items: [],
        color: findColorForCategory(category),
      }
    }
    accumulator[category].items.push(item)
    return accumulator
  }, {})
})

const selectedCategory = ref('')

const markers = ref([])

markers.value = props.items
  .filter(item => item.location && item.location.coordinates)
  .map(item => {
    const colorInfo = props.colors.find(colorItem => colorItem.category === item.category);
    return colorInfo ? { ...item, color: colorInfo.color } : item;
  })

function selectCategory(category) {
  selectedCategory.value = category.items[0].category
  markers.value = category.items.filter(
    (item) => item.location && item.location.coordinates
  )
}
function clearCategory() {
  selectedCategory.value = ''
  markers.value = props.items
}


</script>
<template>
  <div class="relative overflow-hidden mt-6 map-stats">
    <div v-if="items.length" style="z-index: 10" class="w-full flex flex-row flex-wrap  assets-map__directory">
      <h3 v-for="(category, index) in categories" :key="index"
        class="uppercase tracking-wide font-bold cursor-pointer mb-3 text-[12px]" :class="{
      'text-[var(--red)]': selectedCategory === category.items[0].category,
    }" @click="selectCategory(category)">
        <span class="font-bold p-2 hidden" style="background: var(--cyan2)">{{
      category.items.length
    }}</span>
        {{ category.items[0].category }}

        <span class="h-2 w-2 mr-3 rounded-full inline-block" :style="'background-color: ' + category.color"></span>
      </h3>

      <h5 class="uppercase text-[10px] tracking-wide">
        Showing
        <span class="font-bold">
          {{ markers.length }}
          <span v-if="selectedCategory">{{ selectedCategory }}</span></span>
        {{ collection }}.
      </h5>
      <h5 v-if="selectedCategory" @click="clearCategory" class="uppercase text-[10px] clear-btn">
        Show All {{ items.length }}
      </h5>
    </div>
    <div class="w-full h-[540px] relative" id="map-stats__map-4">
      <MapboxMap map-id="map-stats__map-4" :options="{
      style: 'mapbox://styles/mapbox/light-v11', // style URL ,
      center: [-75.4217233, 42.3673604], // starting position
      zoom: 8.5, // starting zoom
    }">
        <MapboxDefaultMarker v-for="marker in markers" :key="marker.id" :marker-id="'marker-' + marker.id"
          :item="marker" :options="{
      color: marker.color,
      lnglat: marker.location.coordinates,
    }" :lnglat="marker.location.coordinates">
          <MapPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates" class="asset-popup">
            <h4 class="asset-popup__subheading mb-4">{{ marker.category }}</h4>
            <h1 class="uppercase font-bold leading-4 asset-popup__heading">
              <span class="font-body opacity-50"></span>
              {{ marker.name }}
            </h1>
            <h3 class="uppercase font-bold leading-4 asset-popup__subheading">{{ marker.address }} {{ marker.address_two
              }}
              {{ marker.city }}, {{ marker.state }} {{ marker.zip }}</h3>
            <div class="w-full flex flex-row items-center mt-4">
              <a :href="marker.website" target="_blank">
                <UAvatar icon="i-heroicons-computer-desktop-20-solid" size="sm" />
              </a>
            </div>
          </MapPopup>
          <!-- <MapboxDefaultPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates">
          <h1 class="uppercase font-bold leading-4">
            <span class="font-body opacity-50">Project:</span>
            {{ marker.name }} Peter
          </h1>

        </MapboxDefaultPopup> -->
        </MapboxDefaultMarker>
        <!-- <MapMarker v-for="marker in markers" :key="marker.id" :marker-id="'marker-' + marker.id" :item="marker" :options="{
      color: marker.color,
      lnglat: marker.location.coordinates,
    }" :lnglat="marker.location.coordinates">
        <MapPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates">
          {{ marker }}
          <h1 class="uppercase font-bold leading-4">
            <span class="font-body opacity-50">Project:</span>
            {{ marker.name }}
          </h1>
          <h4 class="uppercase font-bold text-xs leading-4" style="font-size: 8px">
            <span class="font-body opacity-50">Sponsor:</span>
            {{ marker.sponsor }}
          </h4>
          <h5 v-for="(county, index) in marker.counties" :key="index">
            {{ county.county }}
          </h5>
        </MapPopup>
        </MapMarker> -->

        <MapboxSource source-id="ST84" :source="{
      type: 'geojson',
      data: '/json/southerntier8.geojson',
    }" />
        <MapboxLayer :layer="{
      source: 'ST84',
      id: 'geojson-layer-4',
      type: 'line',
      layout: {
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: { 'line-color': 'rgb(0,255,255)', 'line-width': 2 },
    }" />
        <MapboxGeolocateControl position="top-right" />
      </MapboxMap>
    </div>
  </div>
</template>
<style>
.map-stats {
  width: 100%;
  height: 650px;

}

.assets-map___directory {
  z-index: 10;
  height: 50px;

  h3 {
    font-size: 12px;
    @apply uppercase mr-6 pr-6 mb-6;

    @media (min-width: theme('screens.md')) {}

    span {
      background: var(--cyan2);
      @apply p-2 hidden;
    }
  }




  .clear-btn {
    font-size: 10px;
    background: #eeeeee;
    z-index: 10;
    @apply inline-block uppercase font-bold leading-4 rounded shadow px-2 my-2 cursor-pointer;
  }
}

#map-stats__map,
#map-stats__map-1,
#map-stats__map-2,
#map-stats__map-4 {
  width: 100%;
  height: 500px;
  z-index: 5;
  @apply absolute left-0 top-[40px];
}

.mapboxgl-popup-close-button {
  font-size: 20px !important;
  right: 3px !important;
  top: 3px !important;
}

.asset-popup {

  background: rgba(255, 255, 255, 0.95);
  @apply relative;



  &__subheading {
    font-size: 8px;
    @apply uppercase font-bold leading-4;
  }

  &__badge {
    font-size: 8px;
    background: #eeeeee;
    @apply uppercase font-bold leading-4 rounded shadow px-2 mr-2 mb-2;
  }
}
</style>
