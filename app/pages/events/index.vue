<script setup lang="ts">
import type { PortalEvent } from '#shared/directus/rows'

useHead({ title: 'Events' })
useSeoMeta({
  description: 'Upcoming meetings, workshops and community events across the eight Southern Tier counties.',
})

const { data: events, status } = await useFetch<PortalEvent[]>('/api/events', { default: () => [] })

const view = useQueryParam('view', 'calendar')
const when = useQueryParam('when', 'upcoming')
const county = useQueryParam('county')
const category = useQueryParam('category')
const q = useQueryParam('q')

const today = todayISO()
const filters = computed(() => ({
  when: when.value as EventWhen,
  county: county.value,
  category: category.value,
  q: q.value,
}))
const shown = computed(() => filterEvents(events.value, filters.value, today))
const PAGE = 30
const visible = ref(PAGE)
watch(shown, () => (visible.value = PAGE))
const months = computed(() => groupByMonth(shown.value.slice(0, visible.value)))
const active = computed(() => !!(county.value || category.value || q.value))

// Offer only counties and categories that some event in this time frame actually has.
const inFrame = computed(() => filterEvents(events.value, { when: filters.value.when }, today))
const counties = computed(() =>
  [...new Set(inFrame.value.map((e) => e.county?.county).filter((c): c is string => !!c))]
    .sort()
    .map((value) => ({ value, label: `${value} County` })),
)
const categories = computed(() =>
  [...new Set(inFrame.value.map((e) => e.category).filter((c): c is NonNullable<PortalEvent['category']> => !!c))].map(
    (value) => ({
      value,
      label: EVENT_CATEGORY_LABELS[value] ?? value,
    }),
  ),
)

function clear() {
  county.value = ''
  category.value = ''
  q.value = ''
}
</script>

<template>
  <div class="flex flex-col">
    <BlocksPageHero path="events" question="What is happening in the Southern Tier?" />

    <section class="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12" aria-label="Events">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <AppSegmented
          v-model="when"
          label="Time frame"
          :options="[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'past', label: 'Past' },
          ]"
        />
        <AppSegmented
          v-model="view"
          label="View"
          :options="[
            { value: 'calendar', label: 'Calendar', icon: 'calendar-days' },
            { value: 'list', label: 'List', icon: 'list' },
          ]"
        />
      </div>

      <div class="mb-6 flex flex-col gap-3">
        <div class="flex flex-col gap-3 md:flex-row">
          <FiltersSearch
            v-model="q"
            placeholder="Search events, places or hosts"
            label="Search events"
            class="flex-1"
          />
          <FiltersSelect
            v-if="counties.length"
            v-model="county"
            label="County"
            all-label="All counties"
            icon="map-pinned"
            :options="counties"
            class="md:w-60"
          />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <FiltersChips
            v-if="categories.length > 1"
            v-model="category"
            label="Category"
            all-label="All events"
            :options="categories"
          />
          <AppButton v-if="active" variant="ghost" class="ml-auto" @click="clear">
            <Icon name="lucide:x" />
            Clear filters
          </AppButton>
        </div>
      </div>

      <div v-if="status === 'pending'" class="grid gap-3"><AppSkeleton v-for="n in 3" :key="n" shape="card" /></div>
      <template v-else-if="shown.length">
        <p class="mb-4 text-sm text-ink-muted" aria-live="polite">
          {{ shown.length }} {{ when === 'past' ? 'past' : 'upcoming' }} {{ shown.length === 1 ? 'event' : 'events' }}
        </p>
        <EventsCalendar v-if="view === 'calendar'" :events="shown" :past="when === 'past'" />
        <div v-else class="flex flex-col gap-8">
          <section v-for="month in months" :key="month.key">
            <h2 class="eyebrow mb-3 text-accent-ink">{{ month.label }}</h2>
            <div class="flex flex-col gap-3">
              <EventsEventItem v-for="event in month.events" :key="event.id" :event="event" show-date />
            </div>
          </section>
          <AppButton v-if="shown.length > visible" class="self-center" @click="visible += PAGE">
            Show more ({{ shown.length - visible }} left)
          </AppButton>
        </div>
      </template>
      <AppEmpty
        v-else
        icon="calendar-x"
        :title="when === 'past' ? 'No past events match' : 'No upcoming events match'"
        :description="
          active
            ? 'Try removing a filter.'
            : when === 'past'
              ? 'Nothing has been listed here yet.'
              : 'New events are added all the time, so check back soon.'
        "
      >
        <AppButton v-if="active" @click="clear">Clear filters</AppButton>
        <AppButton v-else-if="when === 'past'" @click="when = 'upcoming'">See upcoming events</AppButton>
      </AppEmpty>
    </section>

    <AppNextStep
      title="Hosting something? Put it on the calendar."
      description="Chambers, partners and members can submit an event. Our staff review it before it appears here."
      :actions="[
        { label: 'Submit an event', to: '/manage' },
        { label: 'Discover the region', to: '/discover-southern-tier', variant: 'outline' },
      ]"
    />
  </div>
</template>
