<script setup lang="ts">
import type { MarkerOptions } from 'mapbox-gl'
import { defineMapboxMarker } from '#imports'
import { onClickOutside, useClipboard } from '@vueuse/core'
const toast = useToast()

const props = defineProps<{
    markerId: string
    item: object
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

const address = computed(() => {
    let address = props.item.address
    if (props.item.city) {
        address += ` ${props.item.city}`
    }
    if (props.item.state) {
        address += `, ${props.item.state}`
    }
    if (props.item.zip) {
        address += ` ${props.item.zip}`
    }
    return address
});

const { copy, isSupported } = useClipboard()

const copyText = async () => {
    if (isSupported) {
        await copy(address.value)
        toast.add({
            icon: 'i-heroicons-exclamation-triangle',
            title: 'Address copied to clipboard.',
            timeout: 3000,
            color: 'cyan',
            closeButton: { icon: 'i-heroicons-x-mark', color: 'cyan', variant: 'solid', padded: true, size: '2xs', ui: { rounded: 'rounded-full' } },
            position: 'top-0 bottom-auto'
        })
    }
}

const show = ref(false)

const handleClick = () => {
    show.value = !show.value
    activeMarkerId.value = show.value ? props.markerId : null
}


onClickOutside(markerRef, () => {
    show.value = false
    activeMarkerId.value = null
})

const normalizeUrl = (url) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    } else {
        return `http://${url}`;
    }
};

</script>

<template>
    <div>
        <div ref="markerRef" @click="handleClick" class="marker rounded-full relative"
            :class="slugify(item.category) + '-marker'" :style="{ zIndex: activeMarkerId === markerId ? '999' : '1' }">
            <transition name="marker">
                <div :id="'popup-' + markerId" v-if="show" class="marker-popup">
                    <!-- <UButton color="gray" variant="solid" :ui="{ rounded: 'rounded-full' }" size="2xs"
                        icon="i-heroicons-x-circle-solid" class="text-[10px] uppercase absolute right-0" /> -->
                    <h4 class="marker-popup__subheading mb-4"><span class="rounded-full relative h-2 w-2 inline-block"
                            :class="slugify(item.category) + '-marker'"></span> {{ item.category }}</h4>

                    <h1 class="uppercase font-bold leading-4 marker-popup__heading">
                        {{ item.name }}
                    </h1>
                    <h5 v-if="address" class="uppercase text-[8px] text-gray-500 flex flex-row items-center"><span
                            class="inline-block">{{ address
                            }}</span>
                        <UButton color="gray" variant="solid" :ui="{ rounded: 'rounded-full' }" size="xs"
                            icon="i-heroicons-clipboard-document" class="text-[10px] uppercase ml-2"
                            @click.stop="copyText" />
                    </h5>
                    <div class="flex flex-row mt-4">
                        <UButton v-if="item.website" icon="i-heroicons-computer-desktop"
                            :to="normalizeUrl(item.website)" :ui="{ rounded: 'rounded-full' }" target="_blank"
                            size="2xs" color="gray" variant="outline" label="Website" :trailing="false"
                            class="mr-2 mb-2 text-[10px] uppercase shadow-lg" @click.stop />
                        <UButton v-if="address" icon="i-heroicons-map"
                            :to="'https://www.google.com/maps/place/' + options.lnglat[1] + ',' + options.lnglat[0]"
                            :ui="{ rounded: 'rounded-full' }" target="_blank" size="2xs" color="gray" variant="outline"
                            label="Directions" :trailing="false" class="mr-2 mb-2 text-[10px] uppercase shadow-lg"
                            @click.stop />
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
}

.marker:hover {
    @apply animate-pulse;
}

.arts-entertainment-marker {
    border-color: #8505fc;
    background: rgba(133, 5, 252, 0.7);
}

.museum-library-cultural-center-marker {
    border-color: #ffe712;
    background: rgba(255, 231, 18, 0.7);
}

.airports-marker {
    border-color: #7a524b;
    background: rgba(122, 82, 75, 0.7);
}

.parks-campgrounds-trails-marker {
    border-color: #04d13b;
    background: rgba(4, 209, 59, 0.7);
    /* background: radial-gradient(circle, rgba(4, 209, 59, 1) 0%, rgba(255, 255, 255, 1) 100%); */
}

.university-college-marker {
    border-color: #1bfa9b;
    background: rgba(27, 250, 155, 0.7);
}

.ski-resort-marker {
    border-color: #ba5543;
    background: rgba(186, 85, 67, 0.7);
}

.racing-marker {
    border-color: #ffa812;
    background: rgba(255, 168, 18, 0.7);

}

.caves-marker {
    border-color: #80695b;
    background: rgba(128, 105, 91, 0.7);
}

.family-fun-amusement-marker {
    border-color: #00bfff;
    background: rgba(0, 191, 255, 0.7);
}

.outdoor-fun-sports-marker {
    border-color: #fa3d1b;
    background: rgba(250, 61, 27, 0.7);
}

.indoor-fun-sports-marker {
    border-color: #de1cfc;
    background: rgba(222, 28, 252, 0.7);
}

.medical-facility-marker {
    border-color: #12efff;
    background: rgba(18, 239, 255, 0.7);
}

.craft-beverages-marker {
    border-color: #a6850f;
    background: rgba(166, 133, 15, 0.7);

}

.fairgrounds-marker {
    border-color: #a66435;
    background: rgba(166, 100, 53, 0.7);

}

.carousel-marker {
    border-color: #003870;
    background: rgba(0, 56, 112, 0.7);
}

.golf-marker {
    border-color: #147530;
    background: rgba(20, 117, 48, 0.7);

}

.marker-popup {
    width: 250px;
    background: rgba(255, 255, 255, 0.95);
    background-color: rgba(255, 255, 255, 0.95);
    opacity: 1;
    z-index: 1000;
    transform: translate(-125px, calc(-100% - 13px)) scale(1);
    transform-origin: center bottom;
    transition: all 0.2s var(--curve);
    @apply p-4 rounded-sm shadow relative;

    &__subheading {
        transition: all 0.2s var(--curve);
        transition-delay: 0.015s;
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
    filter: drop-shadow(0px 4px 2px rgba(0, 0, 0, 0.15));
}



.marker-enter-active,
.marker-leave-active {
    transition: all 0.2s var(--curve);
    transform: translate(-125px, calc(-100% - 13px)) scale(1);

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
    transform: translate(-125px, calc(-100% + 20px)) scale(0.35);

    .marker-popup__subheading {
        transform: translateY(30px);
    }

    .marker-popup__badge {
        transform: translateY(40px);
    }
}
</style>
