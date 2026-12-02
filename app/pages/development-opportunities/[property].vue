<script setup lang="ts">
import type { DevelopmentOpportunity } from '#shared/directus/rows'

const route = useRoute()
const assetUrl = useAssetUrl()

const { data } = await useFetch<DevelopmentOpportunity>(() => `/api/opportunities/${String(route.params.property)}`)
if (!data.value) throw createError({ statusCode: 404, statusMessage: 'Property Not Found', fatal: true })
const property = data as Ref<DevelopmentOpportunity>

useHead({ title: () => property.value.title })
useSeoMeta({
  description: () => truncateHTML(property.value.description, 160) ?? 'A development opportunity in the Southern Tier.',
})

const images = computed(() => property.value.images.map((i) => i.directus_files_id).filter((i): i is string => !!i))
const hero = computed(() => (images.value[0] ? assetUrl(images.value[0], 'large') : null))
const contacts = computed(() =>
  property.value.partners.map((p) => p.partners_id).filter((p): p is NonNullable<typeof p> => !!p),
)
const counties = computed(() =>
  property.value.counties.map((c) => c.counties_id?.county).filter((c): c is string => !!c),
)
const money = (value: number | null) => (value ? `$${value.toLocaleString('en-US')}` : '')

const facts = computed(() =>
  [
    {
      label: 'Location',
      value: property.value.location || [property.value.address, property.value.city].filter(Boolean).join(', '),
    },
    { label: 'County', value: counties.value.join(', ') },
    { label: 'Total project size', value: money(property.value.size) },
    { label: 'Equity amount seeking', value: money(property.value.equity) },
    { label: 'Sponsor', value: property.value.sponsor },
    { label: 'Current project status', value: property.value.current_status },
    { label: 'Land control status', value: property.value.land_status },
  ].filter((fact) => fact.value),
)
const sections = computed(() =>
  [
    { title: `Why ${property.value.title} is a great opportunity`, html: property.value.description },
    { title: 'Other site attributes', html: property.value.attributes },
    { title: 'State and local incentives', html: property.value.incentives },
    { title: 'About the market', html: property.value.about_market },
    { title: 'About the sponsor', html: property.value.about_sponsor },
    { title: 'Economic, social and environmental impact', html: property.value.impact },
  ].filter((section) => section.html),
)

// Gallery: any picture opens large, with previous and next.
const open = ref(false)
const current = ref(0)
function show(index: number) {
  current.value = (index + images.value.length) % images.value.length
  open.value = true
}
</script>

<template>
  <div class="flex flex-col">
    <AppPageHeader
      :image="hero"
      size="sm"
      :eyebrow="[property.type, 'Opportunity'].filter(Boolean).join(' ')"
      :title="property.title"
    >
      <p v-if="property.city">{{ property.city }}, NY</p>
      <template #actions>
        <AppButton to="/development-opportunities" variant="glass">
          <Icon name="lucide:arrow-left" />
          All opportunities
        </AppButton>
      </template>
    </AppPageHeader>

    <div class="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 md:px-8 md:py-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="flex flex-col gap-8">
        <dl v-if="facts.length" class="ios-group">
          <div
            v-for="fact in facts"
            :key="fact.label"
            class="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between sm:gap-6"
          >
            <dt class="text-ink-muted">{{ fact.label }}</dt>
            <dd class="font-bold sm:text-right">{{ fact.value }}</dd>
          </div>
        </dl>

        <section v-for="section in sections" :key="section.title">
          <h2 class="mb-2 text-xl font-bold">{{ section.title }}</h2>
          <BlocksRichText :html="section.html!" />
        </section>

        <section v-if="images.length > 1" aria-label="Photos">
          <h2 class="mb-3 text-xl font-bold">Photos</h2>
          <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <li v-for="(image, index) in images" :key="image">
              <button
                type="button"
                class="ios-press block aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-control)]"
                :aria-label="`Open photo ${index + 1} of ${images.length}`"
                @click="show(index)"
              >
                <img
                  :src="assetUrl(image, 'medium')"
                  :alt="`${property.title}, photo ${index + 1}`"
                  loading="lazy"
                  class="size-full object-cover"
                />
              </button>
            </li>
          </ul>
        </section>
      </div>

      <aside class="lg:sticky lg:top-28 lg:self-start" aria-label="Contact">
        <div class="card-surface p-5">
          <p class="eyebrow text-accent-ink">Interested?</p>
          <h2 class="mt-1 text-lg font-bold">Talk to the local agency</h2>
          <template v-if="contacts.length">
            <div
              v-for="contact in contacts"
              :key="contact.partner"
              class="mt-4 border-t border-foreground/10 pt-4 first:mt-3 first:border-0 first:pt-0"
            >
              <p class="font-bold">{{ contact.partner }}</p>
              <div class="mt-2 flex flex-col items-start gap-2">
                <AppButton v-if="contact.email" :to="`mailto:${contact.email}`" external variant="brand">
                  <Icon name="lucide:mail" />
                  {{ contact.email }}
                </AppButton>
                <AppButton v-if="contact.phone" :to="`tel:${contact.phone.replace(/[^\d+]/g, '')}`" external>
                  <Icon name="lucide:phone" />
                  {{ contact.phone }}
                </AppButton>
              </div>
            </div>
          </template>
          <p v-else class="mt-2 text-sm text-ink-muted">
            Our partner organizations can connect you with the project team.
          </p>
        </div>
      </aside>
    </div>

    <AppNextStep
      title="Want to see more sites?"
      description="Browse every development-ready site, or find the organization that can help you move forward."
      :actions="[
        { label: 'All opportunities', to: '/development-opportunities' },
        { label: 'Find a partner', to: '/partners', variant: 'outline' },
      ]"
    />

    <AppDialog v-model:open="open" :title="`${property.title}, photo ${current + 1} of ${images.length}`">
      <img
        v-if="images[current]"
        :src="assetUrl(images[current], 'large')"
        :alt="`${property.title}, photo ${current + 1}`"
        class="max-h-[70svh] w-full rounded-[var(--radius-control)] object-contain"
      />
      <template #footer>
        <AppButton @click="show(current - 1)">
          <Icon name="lucide:chevron-left" />
          Previous
        </AppButton>
        <AppButton @click="show(current + 1)">
          Next
          <Icon name="lucide:chevron-right" />
        </AppButton>
      </template>
    </AppDialog>
  </div>
</template>
