<script setup lang="ts">
/** One event: a date tile, what, when, where, who, and the links. Used by the list and by the calendar's day panel. */
import type { PortalEvent } from '#shared/directus/rows'

defineProps<{ event: PortalEvent; showDate?: boolean }>()
</script>

<template>
  <article class="card-surface flex gap-4 p-4 md:p-5">
    <div
      class="flex size-16 shrink-0 flex-col items-center justify-center rounded-[var(--radius-control)] bg-brand-navy text-white"
      aria-hidden="true"
    >
      <span class="text-[0.65rem] font-bold tracking-widest text-brand-aqua uppercase">
        {{ parseDay(event.date).toLocaleDateString('en-US', { month: 'short' }) }}
      </span>
      <span class="text-2xl leading-none font-light">{{ parseDay(event.date).getDate() }}</span>
    </div>
    <div class="min-w-0 flex-1">
      <h3 class="text-lg leading-snug font-bold">{{ event.title }}</h3>
      <p class="mt-1 text-sm text-ink-muted">
        <time :datetime="event.date">{{ showDate ? formatLongDate(event.date) : '' }}</time>
        <template v-if="showDate && event.time">·</template>
        <template v-if="event.time">{{ formatClock(event.time) }}</template>
      </p>
      <p v-if="event.location || event.county" class="mt-1 flex items-center gap-1 text-sm text-ink-muted">
        <Icon name="lucide:map-pin" class="size-4 shrink-0" />
        {{ [event.location, event.county ? `${event.county.county} County` : null].filter(Boolean).join(', ') }}
      </p>
      <p v-if="event.partner" class="mt-1 text-sm">
        <span class="text-ink-muted">Hosted by</span>
        <span class="font-bold">{{ event.partner.partner }}</span>
      </p>
      <p v-if="event.admission" class="mt-1 text-sm text-ink-muted">Admission: {{ event.admission }}</p>
      <BlocksRichText v-if="event.description" :html="event.description" class="mt-2 text-sm" />
      <div v-if="event.link || event.registration_url || event.partner?.website" class="mt-3 flex flex-wrap gap-2">
        <AppButton v-if="event.registration_url" :to="event.registration_url" external variant="brand">
          <Icon name="lucide:clipboard-pen" />
          Register
        </AppButton>
        <AppButton v-if="event.link" :to="event.link" external>
          <Icon name="lucide:info" />
          {{ event.link_title || 'Event details' }}
        </AppButton>
        <AppButton v-else-if="event.partner?.website" :to="event.partner.website" external>
          <Icon name="lucide:globe" />
          Host website
        </AppButton>
      </div>
    </div>
  </article>
</template>
