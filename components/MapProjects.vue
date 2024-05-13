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

// markers.value = props.items.filter(
//   (item) => item.location && item.location.coordinates
// )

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
  <div class="relative overflow-hidden map-stats">
    <h2 v-if="amountAwarded" class="w-full text-center uppercase my-4" style="font-size: 11px">
      <span v-if="selectedCategory"><span class="font-bold">${{ amountAwardedCategory.toLocaleString() }}</span>
        out of </span><span class="font-bold">${{ amountAwarded.toLocaleString() }}</span>
      Total Awarded
      <span v-if="selectedCategory">for
        <span class="font-bold">{{ markers.length }} {{ selectedCategory }}</span>
        {{ collection }}</span>
    </h2>
    <div class="min-h-[400px]">
      <MapboxMap map-id="map-stats__map-1" :options="{
      style: 'mapbox://styles/mapbox/light-v11', // style URL ,
      center: [-76.3667233, 42.3673604], // starting position
      zoom: 8, // starting zoom
    }">
        <!-- <MapMarker v-for="marker in markers" :key="marker.id" :marker-id="'marker-' + marker.id" :item="marker" :options="{
      color: '#ff0000',
      lnglat: marker.location.coordinates,
    }" :lnglat="marker.location.coordinates">
        <MapPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates" />

      </MapMarker> -->
        <MapMarker v-for="marker in markers" :key="marker.id" :item="marker" :marker-id="'marker-' + marker.id"
          :lnglat="marker.location.coordinates" marker-class="custom-marker" :options="{
      color: marker.color,
    }">
          <!-- <MapPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates" :item="marker" /> -->
          <!-- <MapboxDefaultPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates" :options="{
      className: 'relative custom-popup', closeButton: true, isOpen: false,
    }">
            <div class="custom-popup__container">

              <h4 class="custom-popup__subheading mb-4">{{ marker.category }}:</h4>
              <h1 class="uppercase font-bold leading-4 marker-popup__heading">
                <span class="font-body opacity-50">Project:</span> {{ marker.name }}
              </h1>
              <h4 class="custom-popup__subheading mb-4">
                <span class="font-body opacity-50">Sponsor:</span>
                {{ marker.sponsor }}
              </h4>
              <div class="w-full flex flex-row flex-wrap items-start font-bold">
                <h4 class="w-full font-body opacity-50 custom-popup__subheading">
                  Counties served:
                </h4>
                <h5 v-for="(county, index) in marker.counties" :key="index" class="custom-popup__badge">
                  {{ county.counties_id.county }}
                </h5>
              </div>
            </div>
          </MapboxDefaultPopup> -->
        </MapMarker>

        <!-- <MapboxDefaultMarker v-for="marker in markers" :key="marker.id" :marker-id="'marker-' + marker.id"
        marker-class="custom-marker" :options="{
      color: '#ff0000',
    }" :lnglat="marker.location.coordinates">
        <MapboxDefaultPopup :popup-id="'popup-' + marker.id" :lnglat="marker.location.coordinates">
          <h1 class="uppercase font-bold leading-4">
            <span class="font-body opacity-50">Project:</span>
            {{ marker.name }} Peter
          </h1>
          <h4 class="uppercase font-bold text-xs leading-4" style="font-size: 8px">
            <span class="font-body opacity-50">Sponsor:</span>
            {{ marker.sponsor }}
          </h4>
        </MapboxDefaultPopup>
      </MapboxDefaultMarker> -->

        <MapboxSource source-id="ST82" :source="{
      type: 'geojson',
      data: '/json/southerntier8.geojson',
    }" />
        <MapboxLayer :layer="{
      source: 'ST82',
      id: 'geojson-layer-2',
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
    <div v-if="items.length" style="z-index: 10"
      class="absolute left-[0px] top-[20px] pl-[10px] pt-[60px] h-full backdrop-blur-md map-stats__directory">
      <h3 v-for="(category, index) in categories" :key="index"
        class="uppercase tracking-wide font-bold cursor-pointer mb-6 map-stats__directory-item" :class="{
      'text-[var(--red)]': selectedCategory === category.items[0].category,
    }" @click="selectCategory(category)">
        <span class="font-bold p-2" style="background: var(--cyan2)">{{
      category.items.length
    }} Peter</span>
        {{ category.items[0].category }}

        <span class="h-4 w-4 rounded-full inline-block" :style="'background-color: ' + category.color"></span>
      </h3>

      <h5 class="uppercase text-xs tracking-wide">
        Showing
        <span class="font-bold">
          {{ markers.length }}
          <span v-if="selectedCategory">{{ selectedCategory }}</span></span>
        {{ collection }}.
      </h5>
      <h5 v-if="selectedCategory" @click="clearCategory" class="clear-btn">
        Show All {{ items.length }}
      </h5>
    </div>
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

  .clear-btn {
    font-size: 10px;
    background: #eeeeee;
    z-index: 10;
    @apply inline-block uppercase font-bold leading-4 rounded shadow px-2 my-2 cursor-pointer;
  }

  #map-stats__map,
  #map-stats__map-1,
  #map-stats__map-2 {
    width: 100%;
    height: 500px;
    z-index: 5;
    @apply absolute left-0 top-[40px];
  }
}

/* .economic-development-marker {
  border-color: #1bfa9b;
  background: #1bfa9b;
}

.workforce-education-development-marker {
  border-color: #ba5543;
  background: #ba5543;
}

.asset-infrastructure-development-marker {
  border-color: #fa3d1b;
  background: #fa3d1b;
}

.shared-services-planning-marker {
  border-color: #49a57e;
  background: #49a57e;
}

.community-development-marker {
  border-color: #7a524b;
  background: #7a524b;
} */

.custom-popup {
  /* width: 250px; */

  /* z-index: 1000; */
  /* transform: translate(-125px, calc(-100% - 20px)); */


  .mapboxgl-popup-close-button {
    font-size: 20px;
    right: 3px;
    top: 3px;
  }

  &___container {
    background: rgba(255, 255, 255, 0.95);
    @apply p-4 relative;
  }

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
