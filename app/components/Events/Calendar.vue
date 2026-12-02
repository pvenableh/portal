<script setup lang="ts">
import type { PortalEvent } from '#shared/directus/schema'

const props = withDefaults(defineProps<{ events?: PortalEvent[] }>(), { events: () => [] })

function formatTime(time: string | null | undefined) {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes))
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
}

const parseDate = (date: string) => new Date(date.replace(/-/g, '/'))

const attrs = computed(() =>
  props.events.map((t) => ({
    key: `event.${t.id}`,
    dates: parseDate(t.date),
    highlight: { color: '#00ffff', style: { backgroundColor: '#00ffff' } },
    dot: { style: { backgroundColor: '#013e51' } },
    popover: { label: t.title + ' @ ' + formatTime(t.time), labelClass: 'uppercase testClass' },
    customData: t,
  })),
)

type DayEvent = { customData: Pick<PortalEvent, 'title' | 'time' | 'description' | 'link' | 'partner'> }

const todaysEvents = ref<DayEvent[]>([])
const selectedDate = ref<ReturnType<typeof destructureDate> | null>(null)

function dayClicked(day: { date: Date; attributes: DayEvent[] }) {
  selectedDate.value = destructureDate(day.date)
  todaysEvents.value = day.attributes
}

onMounted(() => {
  const today = new Date()
  todaysEvents.value = props.events
    .filter((event) => {
      const eventDate = parseDate(event.date)
      return (
        eventDate.getDate() === today.getDate() &&
        eventDate.getMonth() === today.getMonth() &&
        eventDate.getFullYear() === today.getFullYear()
      )
    })
    .map((event) => ({
      customData: {
        title: event.title,
        time: event.time,
        description: event.description,
        link: event.link,
        partner: event.partner,
      },
    }))
})
</script>
<template>
  <div class="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center">
    <client-only>
      <VCalendar
        :attributes="attrs"
        class="flex flex-col items-center justify-center max-w-xl"
        is-expanded
        :min-date="new Date()"
        @dayclick="dayClicked"
      />
    </client-only>
    <div class="max-w-xl px-4 selected-day">
      <h3 class="w-full text-sm font-bold uppercase selected-day__title">
        <span v-if="selectedDate">
          {{ selectedDate.dayName + ' ' + selectedDate.monthName + ' ' + selectedDate.day + ', ' + selectedDate.year }}
        </span>
        <span v-else>Today's</span>
        Events
      </h3>
      <div v-if="!todaysEvents.length" class="text-sm text-gray-500">No events scheduled for this day</div>
      <div v-for="(event, index) in todaysEvents" :key="index" class="selected-day-event">
        <h5 v-if="event?.customData?.title" class="selected-day-event__title">
          <span class="rounded-full inline-block bg-slate-500 h-3 w-3 badge"></span>
          {{ event?.customData?.title }}
        </h5>
        <h5 v-if="event?.customData?.time" class="selected-day-event__subtitle">
          <span class="opacity-30">Time:</span>
          {{ formatTime(event?.customData?.time) }}
        </h5>

        <div
          v-if="event?.customData?.description"
          class="selected-day-event__description"
          v-html="truncateString(event?.customData?.description, 140)"
        ></div>
        <AppButton v-if="event?.customData?.link" :to="event.customData.link" external size="xs" class="px-4 my-2">
          Event Details
          <Icon name="lucide:arrow-right" />
        </AppButton>
        <AppButton
          v-else-if="event?.customData?.partner?.website"
          :to="event.customData.partner.website"
          external
          size="xs"
          class="px-4 my-2"
        >
          View Partner Website
          <Icon name="lucide:arrow-right" />
        </AppButton>
      </div>
    </div>
  </div>
</template>
<style>
@reference "~/assets/css/main.css";

.vc-container {
  border-radius: 0px;
  border: none !important;
  border-color: var(--white) !important;
  font-family: var(--body-font);
  background: none;
  width: 100%;

  @media (min-width: 48rem) {
  }

  .vc-pane-container {
    display: flex;
    justify-content: center;

    @media (min-width: 48rem) {
    }

    .vc-pane-layout {
      width: 100%;
      max-width: 1200px;
    }

    .vc-header {
      margin-bottom: 30px;
    }

    .vc-grid-container {
      width: 100%;
    }
  }

  .vc-arrows-container {
    max-width: 500px;
  }

  .vc-day {
    height: 60px !important;
  }

  .vc-title {
    text-transform: uppercase;
    letter-spacing: 0.35em;
    font-weight: 400;
  }

  .vc-popover {
    .vc-bar {
      background-color: red;
    }
  }

  .vc-dots {
    .vc-dot:nth-of-type(1) {
      opacity: 1;
    }

    .vc-dot:nth-of-type(2) {
      opacity: 0.95;
    }

    .vc-dot:nth-of-type(3) {
      opacity: 0.9;
    }

    .vc-dot:nth-of-type(4) {
      opacity: 0.85;
    }

    .vc-dot:nth-of-type(5) {
      opacity: 0.8;
    }

    .vc-dot:nth-of-type(6) {
      opacity: 0.75;
    }

    .vc-dot:nth-of-type(7) {
      opacity: 0.7;
    }

    .vc-dot:nth-of-type(8) {
      opacity: 0.65;
    }

    .vc-dot:nth-of-type(9) {
      opacity: 0.6;
    }

    .vc-dot:nth-of-type(10) {
      opacity: 0.55;
    }
  }
}

.selected-day {
  max-width: 600px;

  @media (min-width: 48rem) {
    width: 500px;
  }

  &__title {
    border-bottom: 1px solid var(--cyan2);
    @apply mb-4;
  }

  &-event {
    @apply my-2;

    &__title {
      font-size: 14px;
      @apply uppercase tracking-wide font-bold;

      .badge {
        background: var(--cyan2);
      }
    }

    &__subtitle {
      font-size: 10px;
      margin-bottom: 5px;
      @apply uppercase tracking-wide font-bold;
    }

    &__description {
      font-size: 10px !important;

      p,
      span,
      ul,
      ol,
      li {
        font-size: 10px !important;
        font-weight: normal !important;
        font-family: var(--body-font) !important;
      }
    }
  }

  ul {
    list-style: disc;

    .selected-day-event {
      list-style-type: disc;

      h5 {
        position: relative;
        font-size: 13px;
        padding-left: 12px;
        margin-bottom: 5px;
      }

      h5:before {
        content: '';
        width: 5px;
        position: absolute;
        left: 0px;
        top: 5px;
        height: 10px;
        background: var(--blue);
      }
    }
  }
}
</style>
