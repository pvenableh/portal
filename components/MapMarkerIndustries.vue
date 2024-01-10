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
      :style="'background-color: ' + item.industry.color"
    >
      <transition name="scale">
        <div :id="'popup-' + markerId" v-if="show" class="marker-popup">
          <h4
            class="marker-popup__subheading mb-4"
            :style="'color: ' + item.industry.color + ' !important'"
            :class="'text-[' + item.industry.color + ']'"
          >
            {{ item.industry.name }}:
          </h4>
          <h1 class="uppercase font-bold leading-4 marker-popup__heading">
            {{ item.company }}
          </h1>
          <h4 class="marker-popup__subheading mb-4">
            <span class="font-body opacity-50">Address:</span>
            {{ item.address }} {{ item.address_two }} {{ item.city }},
            {{ item.state }} {{ item.zip }}
          </h4>
          <h4 class="marker-popup__subheading mb-4">
            <span class="font-body opacity-50">Website:</span>
            {{ item.website }}
          </h4>
        </div>
      </transition>
    </div>
  </div>
</template>
<style>
.marker {
  border-radius: 50%;
  /* background: rgba(1, 21, 41, 0.05); */
  /* border: 7px solid rgba(1, 21, 41, 0.75); */
  opacity: 0.85 !important;
  width: 14px;
  height: 14px;
}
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
