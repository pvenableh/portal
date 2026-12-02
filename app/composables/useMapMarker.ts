import mapboxgl from 'mapbox-gl'
import type { Ref } from 'vue'

/**
 * Puts a Vue-rendered element on the enclosing <MapboxMap> as a marker.
 *
 * nuxt-mapbox's own `defineMapboxMarker` keeps every marker in one shared reactive object, which makes Vue give up
 * ("Maximum recursive updates exceeded") once a map has more than about 100 markers: the Discover map has 500+.
 * This does the same job with nothing shared. Client only (the maps are wrapped in <client-only>).
 */
export function useMapMarker(el: Ref<HTMLElement | null>, lnglat: () => [number, number]) {
  const mapId = inject<string>('MapID', '')
  let marker: mapboxgl.Marker | null = null

  onMounted(() => {
    useMapbox(mapId, (map) => {
      if (!el.value) return
      marker = new mapboxgl.Marker({ element: el.value }).setLngLat(lnglat()).addTo(map)
    })
  })

  onBeforeUnmount(() => marker?.remove())
}
