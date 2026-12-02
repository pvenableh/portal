<script setup lang="ts">
/**
 * MapAssets: the map for Discover (places) and Public investments (projects). One GeoJSON source with clustering instead of one DOM marker per place (the data has
 * about 940 places), so panning stays smooth on a phone. The parent owns the filters and the list; this component
 * draws the `items` it is given and talks back through three things:
 *
 *   :items       the places to draw (already filtered)
 *   v-model:selected  the place that is open (map flies to it; clicking a dot sets it)
 *   @in-view     ids of the drawn places inside the current viewport (after every move), for the synced list
 *   @unavailable the map can't draw in this browser (no WebGL 2, or the GPU keeps crashing): the parent drops it
 *
 * `fit` says the filters are narrowing the region: the map then fits the drawn places; otherwise it returns to the
 * whole region. Client only (nuxt-mapbox needs the DOM); the parent reserves the space so nothing shifts.
 */
import type { Point } from '#shared/directus/rows'
import type { MapColor } from '#shared/types/portal'

/** Anything with a spot on the map and a category to colour it by: a place on Discover, a public project. */
export interface MapPlace {
  id: number
  category: string | null
  location: Point | null
}

const props = withDefaults(defineProps<{ items?: MapPlace[]; colors?: MapColor[]; fit?: boolean; mapId?: string }>(), {
  items: () => [],
  colors: () => [],
  fit: false,
  mapId: 'discover-map',
})
const selected = defineModel<number | null>('selected', { default: null })
const emit = defineEmits<{ inView: [ids: number[]]; unavailable: [] }>()
const { failed, onContextLost, onContextRestored } = useMapFailure(() => emit('unavailable'))

const FALLBACK_COLOR = '#5b7083'
const REGION_CENTER: [number, number] = [-75.6667233, 42.3673604]
const SOURCE = 'places'

const colorOf = (category: string | null) => props.colors.find((c) => c.category === category)?.color ?? FALLBACK_COLOR
const { width } = useWindowSize()
const zoom = computed(() => (width.value >= 1500 ? 8 : width.value >= 1200 ? 7.5 : width.value >= 768 ? 7 : 6.2))
const initialZoom = zoom.value

function collection(items: MapPlace[]) {
  return {
    type: 'FeatureCollection' as const,
    features: items
      .filter((item) => item.location?.coordinates)
      .map((item) => ({
        type: 'Feature' as const,
        geometry: item.location!,
        properties: { id: item.id, color: colorOf(item.category) },
      })),
  }
}

// Light or dark base map to match the theme. It is chosen when the map is created: the pages give this component a
// `:key` of the colour mode, so toggling the theme builds a fresh map in the other style.
const colorMode = useColorMode()
const mapStyle = colorMode.value === 'dark' ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/light-v11'

let map: import('mapbox-gl').Map | null = null
let ready = false

// A fly-to for a picked place must not shrink the list to what is around it: the visitor is reading that list.
let quiet = false

function reportInView() {
  if (quiet) {
    quiet = false
    return
  }
  if (!map) return
  const bounds = map.getBounds()
  if (!bounds) return
  emit(
    'inView',
    props.items
      .filter((item) => item.location?.coordinates && bounds.contains(item.location.coordinates))
      .map((item) => item.id),
  )
}

function fitToItems() {
  if (!map) return
  const points = props.items.filter((item) => item.location?.coordinates).map((item) => item.location!.coordinates)
  if (props.fit && points.length) {
    const lngs = points.map((p) => p[0])
    const lats = points.map((p) => p[1])
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 56, maxZoom: 11.5, duration: 700 },
    )
  } else {
    map.easeTo({ center: REGION_CENTER, zoom: zoom.value, duration: 700 })
  }
}

function setup(m: import('mapbox-gl').Map) {
  map = m
  m.addSource('region', { type: 'geojson', data: '/json/southerntier8.geojson' })
  m.addLayer({
    id: 'region-line',
    type: 'line',
    source: 'region',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': 'rgb(0,255,255)', 'line-width': 2 },
  })
  m.addSource(SOURCE, {
    type: 'geojson',
    data: collection(props.items),
    cluster: true,
    clusterRadius: 46,
    clusterMaxZoom: 11,
  })
  m.addLayer({
    id: 'clusters',
    type: 'circle',
    source: SOURCE,
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#011529',
      'circle-stroke-color': '#00ffff',
      'circle-stroke-width': 2,
      'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26, 150, 32],
    },
  })
  m.addLayer({
    id: 'cluster-count',
    type: 'symbol',
    source: SOURCE,
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-size': 13,
      'text-font': ['DIN Pro Medium', 'Arial Unicode MS Bold'],
    },
    paint: { 'text-color': '#ffffff' },
  })
  m.addLayer({
    id: 'places',
    type: 'circle',
    source: SOURCE,
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': ['get', 'color'],
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 5, 12, 8],
      'circle-stroke-color': '#ffffff',
      'circle-stroke-width': 1.5,
    },
  })
  m.addLayer({
    id: 'place-selected',
    type: 'circle',
    source: SOURCE,
    filter: ['==', ['get', 'id'], -1],
    paint: {
      'circle-color': 'rgba(0,0,0,0)',
      'circle-radius': 14,
      'circle-stroke-color': '#011529',
      'circle-stroke-width': 3,
    },
  })

  m.on('click', 'clusters', (e) => {
    const feature = e.features?.[0] as
      { properties?: Record<string, any>; geometry?: { coordinates?: number[] } } | undefined
    const clusterId = feature?.properties?.cluster_id
    if (clusterId === undefined) return
    ;(m.getSource(SOURCE) as import('mapbox-gl').GeoJSONSource).getClusterExpansionZoom(
      clusterId,
      (error, expansion) => {
        if (error || expansion == null) return
        m.easeTo({ center: feature!.geometry!.coordinates as [number, number], zoom: expansion + 0.5 })
      },
    )
  })
  m.on('click', 'places', (e) => {
    const id = (e.features?.[0] as { properties?: Record<string, any> } | undefined)?.properties?.id
    if (id !== undefined) selected.value = Number(id)
  })
  for (const layer of ['clusters', 'places']) {
    m.on('mouseenter', layer, () => (m.getCanvas().style.cursor = 'pointer'))
    m.on('mouseleave', layer, () => (m.getCanvas().style.cursor = ''))
  }
  m.on('moveend', reportInView)
  ready = true
  reportInView()
  if (props.fit) fitToItems()
  showSelected()
}

function showSelected() {
  if (!map || !ready) return
  map.setFilter('place-selected', ['==', ['get', 'id'], selected.value ?? -1])
  const item = props.items.find((i) => i.id === selected.value)
  if (item?.location?.coordinates) {
    quiet = true
    map.easeTo({ center: item.location.coordinates, zoom: Math.max(map.getZoom(), 12), duration: 600 })
  }
}

onMounted(() => {
  if (!failed.value) useMapbox(props.mapId, setup)
})
// <MapboxMap> removes the map itself when it unmounts; removing it here too breaks its controls' cleanup.
onBeforeUnmount(() => {
  map = null
})

watch(
  () => props.items,
  (items) => {
    if (!map || !ready) return
    ;(map.getSource(SOURCE) as import('mapbox-gl').GeoJSONSource).setData(collection(items))
    fitToItems()
    // setData settles after the next frame; the viewport list follows the move, or this when nothing moves.
    map.once('idle', reportInView)
  },
)
watch(selected, showSelected)
</script>

<template>
  <MapboxMap
    v-if="!failed"
    :map-id="mapId"
    class="!absolute inset-0 !h-full !w-full"
    :options="{
      style: mapStyle,
      center: REGION_CENTER,
      zoom: initialZoom,
      attributionControl: true,
      cooperativeGestures: false,
    }"
    @webglcontextlost="onContextLost"
    @webglcontextrestored="onContextRestored"
  >
    <MapboxGeolocateControl position="top-right" />
  </MapboxMap>
</template>
