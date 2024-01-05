<script setup lang="ts">
import type { MarkerOptions } from 'mapbox-gl'
import { defineMapboxMarker } from '#imports'
import { onClickOutside } from '@vueuse/core'

const props = defineProps<{
  markerId: string
  item: object
  options: MarkerOptions & { lnglat: [number, number] }
}>()
const markerRef = ref<HTMLElement | null>(null)

const marker = defineMapboxMarker(
  props.markerId,
  props.options,
  markerRef,
  (m) => {
    m.setLngLat(props.options.lnglat)
  }
)

const show = ref(false)

onClickOutside(() => {
  show.value = false
})
</script>

<template>
  <div>
    <div
      ref="markerRef"
      @click="show = !show"
      class="marker rounded-full relative"
      style="
        border-radius: 50%;
        background: rgba(1, 21, 41, 0.05);
        border: 3px solid rgba(1, 21, 41, 0.65);
        width: 18px;
        height: 18px;
      "
    >
      <transition name="page">
        <div :id="'popup-' + markerId" v-if="show" class="marker-popup">
          <h1 class="uppercase font-bold leading-4">
            <span class="font-body opacity-50">Project:</span> {{ item.name }}
          </h1>
          <h4
            class="uppercase font-bold text-xs leading-4"
            style="font-size: 8px"
          >
            <span class="font-body opacity-50">Sponsor:</span>
            {{ item.sponsor }}
          </h4>
        </div>
      </transition>
    </div>
  </div>
</template>
<style>
.marker {
  width: 18px;
  height: 18px;
  filter: drop-shadow(0px 0px 2px rgba(255, 0, 92, 0.05));
  cursor: pointer;
}
.marker-popup {
  width: 250px;
  background: rgba(255, 255, 255, 0.95);
  z-index: 1000;
  @apply p-4 rounded-sm shadow;
}
</style>
