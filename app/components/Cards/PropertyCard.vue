<script setup lang="ts">
import type { DevelopmentOpportunity } from '#shared/directus/rows'

const props = defineProps<{ property: DevelopmentOpportunity }>()

const assetUrl = useAssetUrl()
const link = computed(() => `/development-opportunities/${props.property.url}`)
const image = computed(() => props.property.images[0]?.directus_files_id)
const where = computed(() => [props.property.city, props.property.state].filter(Boolean).join(', '))
const counties = computed(() =>
  props.property.counties.map((c) => c.counties_id?.county).filter((c): c is string => !!c),
)
const partners = computed(() =>
  props.property.partners.map((p) => p.partners_id?.partner).filter((p): p is string => !!p),
)
const excerpt = computed(() => truncateHTML(props.property.description, 180))
const money = (value: number) => `$${value.toLocaleString('en-US')}`
</script>

<template>
  <AppCard :to="link" padding="none" class="flex h-full flex-col overflow-hidden">
    <template #media>
      <div class="relative aspect-[16/10] bg-brand-navy">
        <img
          v-if="image"
          :src="assetUrl(image, 'medium')"
          :alt="`Photo of ${property.title}`"
          loading="lazy"
          class="size-full object-cover"
        />
        <Icon v-else name="lucide:building-2" class="absolute inset-0 m-auto size-9 text-brand-aqua/70" />
        <span
          v-if="property.type"
          class="absolute top-3 left-3 rounded-full bg-brand-navy px-3 py-1 text-xs font-bold tracking-wider text-brand-aqua uppercase"
        >
          {{ property.type }}
        </span>
      </div>
    </template>
    <div class="flex flex-1 flex-col gap-2 p-5">
      <h2 class="text-lg leading-snug font-bold">{{ property.title }}</h2>
      <p v-if="where || counties.length" class="flex items-center gap-1 text-sm text-ink-muted">
        <Icon name="lucide:map-pin" class="size-4 shrink-0" />
        {{ [where, counties.length ? `${counties.join(', ')} County` : ''].filter(Boolean).join(' · ') }}
      </p>
      <dl v-if="property.size || property.equity" class="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <div v-if="property.size">
          <dt class="inline text-ink-muted">Project size:</dt>
          <dd class="inline font-bold">{{ money(property.size) }}</dd>
        </div>
        <div v-if="property.equity">
          <dt class="inline text-ink-muted">Equity sought:</dt>
          <dd class="inline font-bold">{{ money(property.equity) }}</dd>
        </div>
      </dl>
      <p v-if="excerpt" class="text-sm text-ink-muted">{{ excerpt }}</p>
      <p v-if="partners.length" class="text-xs text-ink-muted">With {{ partners.join(', ') }}</p>
      <p class="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-bold text-accent-ink">
        See the details
        <Icon name="lucide:arrow-right" class="size-4" />
      </p>
    </div>
  </AppCard>
</template>
