<script setup lang="ts">
/**
 * The month calendar: a dot on every day with events, and the chosen day's events beside it. v-calendar draws the grid
 * (client only: it reads the window). The parent has already filtered the events; `past` lets the grid go back in time.
 */
import { Calendar as VCalendar } from 'v-calendar'
import 'v-calendar/style.css'
import type { PortalEvent } from '#shared/directus/rows'

const props = defineProps<{ events: PortalEvent[]; past?: boolean }>()
const colorMode = useColorMode()

const byDay = computed(() => {
  const map = new Map<string, PortalEvent[]>()
  for (const event of props.events) {
    const day = event.date.slice(0, 10)
    map.set(day, [...(map.get(day) ?? []), event])
  }
  return map
})

const today = todayISO()
const selected = ref(byDay.value.has(today) ? today : (props.events[0]?.date.slice(0, 10) ?? today))
// The filters changed under us: if the chosen day lost its events, move to the first day that has some.
watch(byDay, (days) => {
  if (!days.has(selected.value)) selected.value = [...days.keys()][0] ?? today
})

const attributes = computed(() => [
  ...[...byDay.value.keys()].map((day) => ({ key: `day.${day}`, dates: [parseDay(day)], dot: { color: 'cyan' } })),
  { key: 'selected', dates: [parseDay(selected.value)], highlight: { color: 'cyan', fillMode: 'light' as const } },
])
const dayEvents = computed(() => byDay.value.get(selected.value) ?? [])

function pick(day: { id: string }) {
  selected.value = day.id
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
    <div class="card-surface p-3 md:p-5">
      <ClientOnly>
        <VCalendar
          :attributes="attributes"
          :min-date="past ? undefined : new Date()"
          :max-date="past ? new Date() : undefined"
          :is-dark="colorMode.value === 'dark'"
          is-expanded
          borderless
          transparent
          class="events-calendar"
          @dayclick="pick"
        >
          <!-- The arrows are bare icons in v-calendar: give them names. -->
          <template #header-prev-button>
            <Icon name="lucide:chevron-left" class="size-6" aria-hidden="true" />
            <span class="sr-only">Previous month</span>
          </template>
          <template #header-next-button>
            <Icon name="lucide:chevron-right" class="size-6" aria-hidden="true" />
            <span class="sr-only">Next month</span>
          </template>
        </VCalendar>
        <template #fallback><AppSkeleton shape="image" class="aspect-[4/3]" /></template>
      </ClientOnly>
    </div>
    <div>
      <h3 class="mb-3 font-regular text-lg">{{ formatLongDate(selected) }}</h3>
      <div v-if="dayEvents.length" class="flex flex-col gap-3">
        <EventsEventItem v-for="event in dayEvents" :key="event.id" :event="event" />
      </div>
      <p v-else class="rounded-[var(--radius-card)] bg-surface-sunken p-5 text-ink-muted">
        Nothing is listed for this day. Days with a dot have events.
      </p>
    </div>
  </div>
</template>

<style>
/* v-calendar, on the portal's tokens. */
.events-calendar {
  --vc-font-family: var(--font-sans, inherit);
  --vc-bg: transparent;
  --vc-day-content-hover-bg: color-mix(in srgb, var(--accent-brand) 14%, transparent);
  font-family: inherit;
  width: 100%;
}
.events-calendar .vc-day {
  min-height: 3.5rem;
}
.events-calendar .vc-title {
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.events-calendar .vc-weekday {
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
</style>
