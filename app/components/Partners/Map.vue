<script setup lang="ts">
/**
 * PartnersMap: a small, non-scrolling Mapbox map with one marker for a partner's office. Renders nothing without a Mapbox
 * token or when the map can't draw in this browser (the address and a directions link next to it still tell the visitor
 * where it is). Client only.
 */
const props = defineProps<{ coordinates: [number, number]; name: string }>()
const colorMode = useColorMode()
const hasToken = !!useRuntimeConfig().public.mapbox?.accessToken
const { failed, onContextLost, onContextRestored } = useMapFailure()
</script>

<template>
  <ClientOnly v-if="hasToken">
    <div
      v-if="!failed"
      class="h-56 overflow-hidden rounded-[var(--radius-control)]"
      role="img"
      :aria-label="`Map showing ${props.name}`"
    >
      <MapboxMap
        map-id="partner-map"
        class="size-full"
        :options="{
          style: colorMode.value === 'dark' ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/light-v11',
          center: props.coordinates,
          zoom: 11,
          scrollZoom: false,
        }"
        @webglcontextlost="onContextLost"
        @webglcontextrestored="onContextRestored"
      >
        <MapboxDefaultMarker marker-id="partner-marker" :lnglat="props.coordinates" />
        <MapboxNavigationControl position="top-right" :show-compass="false" />
      </MapboxMap>
    </div>
  </ClientOnly>
</template>
