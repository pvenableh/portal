<script setup lang="ts">
import type { PortalEvent } from '#shared/directus/schema'

const route = useRoute()
const { data: events } = await useFetch<PortalEvent[]>('/api/events', { default: () => [] })

function formatDate(date: string) {
  return new Date(date.replace(/-/g, '/')).toLocaleDateString('en-us', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const panel = ref<'calendar' | 'list'>('calendar')
const previousPanelKey = ref(1)
const animateName = ref('slide-right')
function changePanel(newPanel: 'calendar' | 'list', key: number) {
  animateName.value = previousPanelKey.value < key ? 'slide-left' : 'slide-right'
  previousPanelKey.value = key
  panel.value = newPanel
}
</script>

<template>
  <div class="relative mb-24 flex flex-col items-center justify-center events">
    <BlocksPageHeader v-if="route.name" :path="String(route.name)"></BlocksPageHeader>

    <div class="w-full mt-20 max-w-xl events__nav">
      <div
        class="events__nav-item justify-start"
        :class="{ active: panel === 'calendar' }"
        @click.prevent="changePanel('calendar', 1)"
      >
        <h5>Calendar</h5>
      </div>
      <div
        class="events__nav-item justify-center"
        :class="{ active: panel === 'list' }"
        @click.prevent="changePanel('list', 2)"
      >
        <h5>List</h5>
      </div>
    </div>
    <div class="events__container">
      <transition :name="animateName" mode="out-in">
        <div v-if="panel === 'calendar'" key="1" class="w-full flex items-center justify-center flex-col">
          <EventsCalendar :events="events" class="w-full" />
        </div>
        <div v-else-if="panel === 'list'" key="2" class="w-full flex items-center justify-center flex-col max-w-xl">
          <div v-for="(event, index) in events" :key="index" class="shadow-lg border-1 mb-12 p-4 w-full">
            <h1 v-if="event.title" class="mb-4 uppercase leading-4">
              {{ event.title }}
            </h1>
            <h2 class="uppercase text-xs tracking-wide">
              {{ formatDate(event.date) }}
            </h2>
            <h3 v-if="event.partner" class="uppercase text-xs tracking-wide font-bold">
              <span class="font-body opacity-50">Partner:</span>
              {{ event.partner.partner }}
            </h3>

            <div v-if="event.description" class="text-xs my-2" v-html="event.description"></div>
            <div
              v-if="event.registration_url || event.link"
              class="flex items-center justify-center flex-row border-t pt-4 mt-4"
            >
              <a
                v-if="event.link"
                :href="event.link"
                target="_blank"
                class="flex-grow text-center uppercase text-xs tracking-wide"
              >
                Event Details
                <Icon name="mdi-light:information" class="inline-block -mb-[2px]" />
              </a>
              <a
                v-if="event.registration_url"
                :href="event.registration_url"
                target="_blank"
                class="flex-grow text-center uppercase text-xs tracking-wide"
              >
                Register Online
                <Icon name="mdi-light:clipboard-plus" class="inline-block -mb-[2px]" />
              </a>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>
<style lang="css">
@reference "~/assets/css/main.css";

.events {
  &__nav {
    @apply flex flex-row justify-around items-center mb-8;

    &-item {
      opacity: 0.5;
      transition: all 0.3s var(--curve);

      @apply tracking-wider uppercase cursor-pointer mb-2 w-1/2 flex items-center relative;

      h5 {
        width: 80%;
        font-size: 10px;
        @apply text-center;
      }
    }

    .events__nav-item::after {
      content: '';
      display: block;
      width: 0%;
      height: 1px;
      bottom: -5px;
      left: 50%;
      background: var(--grey);
      transition: all 0.3s var(--curve);
      transform-origin: center;
      @apply absolute;
    }

    .events__nav-item.active {
      opacity: 1;
    }

    .events__nav-item:hover {
      opacity: 1;
    }

    .events__nav-item:hover::after,
    .events__nav-item.active::after {
      width: 80%;
      left: 10%;
    }

    .events__nav-item:nth-of-type(1):hover::after,
    .events__nav-item:nth-of-type(1).active::after {
      width: 80%;
      left: 0%;
    }

    .events__nav-item:nth-of-type(2):hover::after,
    .events__nav-item:nth-of-type(2).active::after {
      width: 80%;
      left: 10%;
    }
  }

  &__container {
    @apply flex flex-col justify-center items-center w-full;

    @media (min-width: 48rem) {
    }

    @media (min-width: 48rem) {
    }
  }

  .transition-container {
    @apply w-full;
  }

  &__panel {
    @apply w-full max-w-xl;
  }
}
</style>
