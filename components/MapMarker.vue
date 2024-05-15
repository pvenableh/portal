<script setup lang="ts">
import type { MarkerOptions } from 'mapbox-gl'
import { defineMapboxMarker } from '#imports'
import { onClickOutside } from '@vueuse/core'

const props = defineProps<{
  markerId: string
  item: {
    id: string
    name: string
    status: string
    sponsor: string
    category: string
    counties: { counties_id: { county: string } }[]
    location: { coordinates: [number, number] }
  }
  options: MarkerOptions & { lnglat: [number, number] }
}>()
const markerRef = ref<HTMLElement | null>(null)
const activeMarkerId = ref<string | null>(null)

const marker = defineMapboxMarker(
  props.markerId,
  props.options,
  markerRef,
  (m) => {
    m.setLngLat(props.options.lnglat)
  }
)

const show = ref(false)

const handleClick = () => {
  show.value = !show.value
  activeMarkerId.value = show.value ? props.markerId : null
}

onClickOutside(() => {
  show.value = false
  activeMarkerId.value = null
})
</script>

<template>
  <div>
    <div ref="markerRef" @click="handleClick" class="marker rounded-full relative"
      :class="slugify(item.category) + '-marker'" :style="{ zIndex: activeMarkerId === markerId ? '999' : '1' }">

      <transition name="marker">
        <div :id="'popup-' + markerId" v-if="show" class="marker-popup">
          <h4 class="marker-popup__subheading mb-4">{{ item.category }}</h4>
          <h4 class="marker-popup__subheading mb-1"><span class="font-body opacity-50">Status:</span> {{ item.status }}
          </h4>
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
            <h5 v-for="(county, index) in item.counties" :key="index" class="marker-popup__badge">
              {{ county.counties_id.county }}
            </h5>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>
<style>
.marker {
  border-radius: 50%;
  /* background: rgba(1, 21, 41, 0.05); */
  border-width: 1.5px;
  border-style: solid;
  border-color: inherit;
  opacity: 1 !important;
  width: 16px;
  height: 16px;
  /* box-shadow: 0 20px 30px rgba(0, 0, 0, 0.05), 0 10px 10px rgba(0, 0, 0, 0.075); */

}

.economic-development-marker {
  border-color: #1bfa9b;
  background: rgba(27, 250, 155, 0.7);
}

.workforce-education-development-marker {
  border-color: #ba5543;
  background: rgba(186, 85, 67, 0.7);
}

.asset-infrastructure-development-marker {
  border-color: #fa3d1b;
  background: rgba(250, 61, 27, 0.7);
}

.shared-services-planning-marker {
  border-color: #49a57e;
  background: rgba(73, 165, 126, 0.7);
}

.community-development-marker {
  border-color: #7a524b;
  background: rgba(122, 82, 75, 0.7);
}

.marker-popup {
  width: 250px;
  background: rgba(255, 255, 255, 0.95);
  background-color: rgba(255, 255, 255, 0.95);
  z-index: 1000;
  transform: translate(-132.5px, calc(-100% - 18px)) scale(1);
  transform-origin: center bottom;
  transition: all 0.2s var(--curve);
  @apply p-4 rounded-sm shadow relative;

  &__subheading {
    transition: all 0.2s var(--curve);
    transition-delay: 0.025s;
    font-size: 8px;
    @apply uppercase font-bold leading-4;
  }

  &__badge {
    transition: all 0.2s var(--curve);
    transition-delay: 0.025s;
    font-size: 8px;
    background: #eeeeee;
    @apply uppercase font-bold leading-4 rounded shadow px-2 mr-2 mb-2;
  }
}

.marker-popup::after {
  content: '';
  width: 0px;
  height: 0px;
  border-style: solid;
  border-width: 15px 20px 0 20px;
  border-color: rgba(255, 255, 255, 0.95) transparent transparent transparent;
  transform: rotate(0deg);
  left: calc(50% - 13px);
  @apply absolute -bottom-[15px];
}

.marker-enter-active,
.marker-leave-active {
  transition: all 0.2s var(--curve);
  transform: translate(-132.5px, calc(-100% - 18px)) scale(1);

  .marker-popup__subheading {
    transform: translateY(0px);
  }

  .marker-popup__badge {
    transform: translateY(0px);
  }
}

.marker-enter-from,
.marker-leave-to {
  transition: all 0.2s var(--curve);
  opacity: 0;
  transform: translate(-132.5px, calc(-100% + 20px)) scale(0.35);

  .marker-popup__subheading {
    transform: translateY(30px);
  }

  .marker-popup__badge {
    transform: translateY(40px);
  }
}
</style>
