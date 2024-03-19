<template>
  <div class="w-full h-screen">
    <client-only>
      <google-map api-key="AIzaSyB1D-WWH7iRloGgME3afABm9s5EYGSSquQ" ref="mapRef" :center="center" :zoom="5"
        map-type-id="satellite" style="width: 100%; height: 500px">
        <!-- <marker-cluster>
          <custom-marker
            v-for="marker in asyncMarkers"
            :key="marker.id"
            :options="{
              position: {
                lat: marker.latitude,
                lng: marker.longitude,
              },
              anchorPoint: 'BOTTOM_CENTER',
            }"
          >
            <img
              src="https://vuejs.org/images/logo.png"
              width="50"
              height="50"
            />
          </custom-marker>
        </marker-cluster> -->
      </google-map>
    </client-only>
  </div>
</template>

<script setup>
// import {
//   CustomMarker,
//   GoogleMap,
//   Marker,
//   MarkerCluster,
// } from 'vue3-google-map';
import { GoogleMap, Marker } from 'vue3-google-map'
const center = ref({
  lat: 42.3673604, lng: -74.044502 - 76.3667233
});

const mapRef = ref();

// const errors = ref();
// const asyncMarkers = ref([]);
</script>

<style>
body {
  margin: 0;
}
</style>
