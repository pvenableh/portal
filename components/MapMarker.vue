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
      <transition name="scale">
        <div :id="'popup-' + markerId" v-if="show" class="marker-popup">
          <h4 class="marker-popup__subheading mb-4">{{ item.category }}:</h4>
          <h1 class="uppercase font-bold leading-4 marker-popup__heading">
            <span class="font-body opacity-50">Project:</span> {{ item.name }}
          </h1>
          <h4 class="marker-popup__subheading mb-4">
            <span class="font-body opacity-50">Sponsor:</span>
            {{ item.sponsor }}
          </h4>
          <div class="w-full flex flex-row flex-wrap items-start font-bold">
            <h4 class="w-full font-body opacity-50 marker-popup__subheading">
              Counties served:
            </h4>
            <h5
              v-for="(county, index) in item.counties"
              :key="index"
              class="marker-popup__badge"
            >
              {{ county.counties_id.county }}
            </h5>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>
<style>
.marker-popup {
  width: 250px;
  background: rgba(255, 255, 255, 0.95);
  z-index: 1000;
  transform: translate(-125px, calc(-100% - 20px));
  @apply p-4 rounded-sm shadow relative;

  &__subheading {
    font-size: 8px;
    @apply uppercase font-bold leading-4;
  }
  &__badge {
    font-size: 8px;
    background: #eeeeee;
    @apply uppercase font-bold leading-4 rounded shadow px-2
      mr-2 mb-2;
  }
}
.marker-popup::after {
  width: 0px;
  height: 0px;
  border-style: solid;
  border-width: 150px 100px 0 100px;
  border-color: #ff4532 transparent transparent transparent;
  transform: rotate(0deg);
  @apply absolute -bottom-[20px] left-[50%];
}
</style>
