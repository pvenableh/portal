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
});





// Function to find color for a given category
const findColorForCategory = (category) => {
  let colorObj = props.colors.find((colorItem) => colorItem.category === category);
  return colorObj ? colorObj.color : null;
};

// Computed property to organize items by category
const categories = computed(() => {
  return props.items.reduce((accumulator, item) => {
    const category = item.category;
    if (!accumulator[category]) {
      accumulator[category] = {
        items: [],
        color: findColorForCategory(category),
      };
    }
    accumulator[category].items.push(item);
    return accumulator;
  }, {});
});

const selectedCategory = ref('');
const selectedStatus = ref('active');
const markers = ref([]);

// Initialize markers with items having coordinates
markers.value = props.items.filter((item) => item.location && item.location.coordinates);

// Function to filter markers by category
function selectCategory(category) {
  selectedCategory.value = category.items[0].category;
  markers.value = category.items.filter((item) => item.location && item.location.coordinates);
}

// Function to clear category filter
function clearCategory() {
  selectedCategory.value = '';
  markers.value = props.items.filter((item) => item.location && item.location.coordinates);
}

// Computed property to calculate total amount awarded
const amountAwarded = computed(() => {
  return props.items.reduce((acc, item) => {
    if (!item.total_amount_awarded) {
      return acc;
    } else {
      const amount = parseInt(item.total_amount_awarded.replace(/,/g, ''), 10);
      return acc + amount;
    }
  }, 0);
});

// Computed property to calculate total amount awarded within selected category
const amountAwardedCategory = computed(() => {
  return filteredMarkers.value.reduce((acc, item) => {
    if (!item.total_amount_awarded) {
      return acc;
    } else {
      const amount = parseInt(item.total_amount_awarded.replace(/,/g, ''), 10);
      return acc + amount;
    }
  }, 0);
});


function filterByStatus(status) {
  selectedStatus.value = status;
}

const filteredMarkers = computed(() => {
  let filtered = markers.value;
  if (selectedStatus.value !== 'all') {
    filtered = filtered.filter(marker => marker.status === selectedStatus.value);
  }
  if (selectedCategory.value !== '') {
    filtered = filtered.filter(marker => marker.category === selectedCategory.value);
  }
  return filtered;
});
const isMapLoaded = ref(false)
const routeData = ref(null)

const fetchRoute = async (start, end) => {
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${start.join(',')};${end.join(',')};${middle.join(',')}?steps=true&geometries=geojson&access_token=pk.eyJ1IjoicHZlbmFibGVoIiwiYSI6ImNscGxobjF3cjAwNXUycm50aHRldnY5YW4ifQ.TqOx2tnYwtW_traThtFFng`
  const response = await fetch(url)

  const data = await response.json()
  console.log(data)
  routeData.value = data.routes[0].geometry
  console.log(routeData.value)
}

// Example coordinates, replace with your actual start and end coordinates
const start = [-75.8667233, 42.3673604]
const middle = [-75.0621865416119, 42.4542010027431]
const end = [-75.5000000, 42.0000000]

const screenWidth = ref(window.innerWidth);

// Watch for screen size changes
const updateScreenWidth = () => {
  screenWidth.value = window.innerWidth;
};
window.addEventListener('resize', updateScreenWidth);

const zoomLevel = computed(() => {
  if (screenWidth.value >= 1500) {
    return 8; // Desktop
  } else if (screenWidth.value >= 1200) {
    return 7; // Desktop
  } else if (screenWidth.value >= 768) {
    return 7; // Tablet
  } else {
    return 6; // Mobile
  }
});

onMounted(() => {
  window.addEventListener('resize', updateScreenWidth);
});
onUnmounted(() => {
  window.removeEventListener('resize', updateScreenWidth);
});

const onMapLoad = async () => {
  isMapLoaded.value = true
  // await fetchRoute(start, end)
}

</script>
<template>
  <div class="relative overflow-hidden map-box">
    <h2 v-if="amountAwarded && filteredMarkers.length > 0" class="w-full max-w-96 mx-auto text-center uppercase my-4"
      style="font-size: 11px">
      <span v-if="selectedCategory || selectedStatus !== 'all'"><span class="font-bold">${{
        amountAwardedCategory.toLocaleString() }}</span>
      </span><span v-else class="font-bold">${{ amountAwarded.toLocaleString() }} Total</span>
      Awarded
      <span v-if="selectedCategory || selectedStatus !== 'all'">for

        <span class="font-bold">{{ filteredMarkers.length }} <span v-if="selectedStatus !== 'all'"
            class="inline-block "> {{ selectedStatus }} </span> {{ selectedCategory }}</span>
        {{ collection }}</span>
    </h2>
    <h2 v-else class="w-full max-w-96 mx-auto text-center uppercase my-4 font-bold" style="font-size: 11px">No Results
    </h2>
    <MapboxMap map-id="map-stats__map-1" :options="{
      style: 'mapbox://styles/mapbox/light-v11', // style URL
      center: [-75.8667233, 42.3673604], // starting position
      zoom: zoomLevel, // starting zoom
    }" @load="onMapLoad">
      <MapMarker v-for="marker in filteredMarkers" :key="marker.id" :marker-id="'marker-' + marker.id" :item="marker"
        :options="{
          color: '#ff0000',
          lnglat: marker.location.coordinates,
        }" :lnglat="marker.location.coordinates" />


      <!-- Route Source and Layer -->
      <!-- <MapboxSource v-if="routeData" source-id="route" :source="{
      type: 'geojson',
      data: routeData,
    }" />
      <MapboxLayer v-if="routeData" :layer="{
      source: 'route',
      id: 'route-layer',
      type: 'line',
      layout: {
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: { 'line-color': '#3887be', 'line-width': 5 },
    }" /> -->


      <MapboxSource v-if="isMapLoaded" source-id="ST82" :source="{
        type: 'geojson',
        data: '/json/southerntier8.geojson',
      }" />
      <MapboxLayer v-if="isMapLoaded" :layer="{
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
    <div v-if="items.length" style="z-index: 10"
      class="xl:absolute xl:left-[0px] xl:top-[60px] pl-[10px] xl:pt-[60px] xl:h-full xl:backdrop-blur-md flex-row flex-wrap xl:flex-col flex xl:pr-[20px] shadow-lg border-r map-stats__directory">
      <div class="flex flex-row w-full mb-2 xl:mb-6">


        <UButton @click="filterByStatus('active')" :ui="{ rounded: 'rounded-full' }" color="gray" variant="outline"
          class="transition-all hover:bg-[var(--cyan2)] hover:text-gray-400 uppercase font-bold text-xs mr-1 map-stats__directory"
          :class="{ 'bg-gray-400 text-white': selectedStatus === 'active' }">
          Active </UButton>
        <UButton @click="filterByStatus('completed')" :ui="{ rounded: 'rounded-full' }" color="gray" variant="outline"
          class="transition-all hover:bg-[var(--cyan2)] hover:text-gray-400 uppercase font-bold text-xs mr-1  map-stats__directory"
          :class="{ 'bg-gray-400 text-white': selectedStatus === 'completed' }">
          Completed </UButton>
        <UButton @click="filterByStatus('pending')" :ui="{ rounded: 'rounded-full' }" color="gray" variant="outline"
          class="transition-all hover:bg-[var(--cyan2)] hover:text-gray-400 uppercase font-bold text-xs mr-1 map-stats__directory"
          :class="{ 'bg-gray-400 text-white': selectedStatus === 'pending' }">
          Pending </UButton>
        <!-- <UButton @click="filterByStatus('all')" :ui="{ rounded: 'rounded-full' }" color="gray" variant="outline"
          class="transition-all hover:bg-[var(--cyan2)] hover:text-gray-400 uppercase font-bold text-xs map-stats__directory"
          :class="{ 'bg-gray-400 text-white': selectedStatus === 'all' }">
          All </UButton> -->
      </div>
      <h3 v-for=" (category, index) in categories" :key="index"
        class="uppercase tracking-wide font-bold cursor-pointer mb-1 lg:mb-3 text-[12px]" :class="{
          'text-[var(--red)]': selectedCategory === category.items[0].category,
        }" @click="selectCategory(category)">
        <span class="font-bold p-2 hidden" style="background: var(--cyan2)">{{
          category.items.length
          }}</span>
        {{ category.items[0].category }}

        <span class="h-2 w-2 mr-3 rounded-full inline-block" :style="'background-color: ' + category.color"></span>
      </h3>
      <div class="flex w-full flex-row flex-wrap mb-6 mt-2 sm:mt-3 xl:mb-0 xl:max-w-96">
        <h5 class="w-full uppercase text-xs tracking-wide">
          Showing
          <span class="font-bold">
            {{ filteredMarkers.length }}
            <span v-if="selectedStatus !== 'all'" class="inline-block mr-1 cyan-txt"> {{ selectedStatus }} </span>
            <span v-if="selectedCategory">{{ selectedCategory }}</span></span>
          {{ collection }}.
        </h5>
        <UButton v-if="selectedCategory" @click="clearCategory" :ui="{ rounded: 'rounded-full' }" color="gray"
          variant="outline" class="uppercase inline-block text-xs font-bold mt-4">
          Clear Selected Category</UButton>
      </div>
    </div>
  </div>
</template>
<style>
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


  #map-stats__map-1 {
    width: 100%;

    z-index: 5;
    @apply absolute lg:left-0 top-[200px] md:top-[160px] xl:top-[60px] border-t border-b;

    @media (min-width: theme('screens.md')) {
      /* height: 500px; */
    }
  }
}
</style>
