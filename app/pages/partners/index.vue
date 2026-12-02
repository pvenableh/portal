<script setup lang="ts">
import { formatNeed, matchPartners, parseNeed, type PartnerListItem } from '#shared/home'
import type { ServiceSummary } from '#shared/search'

/**
 * /partners: the partner finder. The visitor says what they are looking for (service chips or a sentence); every
 * organization offering any of it is listed, those offering more of it first. State lives in the address
 * (`?need=site-selection,incentives-capital&type=Chamber`) so a search can be shared and search results can link here.
 */
const route = useRoute()
const router = useRouter()

const [
  { data: services, error: servicesError, refresh: refreshServices },
  { data: partners, error: partnersError, refresh: refreshPartners, status },
] = await Promise.all([
  useFetch<ServiceSummary[]>('/api/services', { default: () => [] }),
  useFetch<PartnerListItem[]>('/api/partners', { default: () => [] }),
])

const knownSlugs = computed(() => new Set(services.value.map((s) => s.slug)))
const selectedSlugs = computed(() => parseNeed(route.query.need).filter((s) => knownSlugs.value.has(s)))
const selected = computed(() => services.value.filter((s) => selectedSlugs.value.includes(s.slug)))
const selectedIds = computed(() => selected.value.map((s) => s.id))
const types = computed(() => (typeof route.query.type === 'string' ? route.query.type.split('|').filter(Boolean) : []))

function setQuery(next: { need?: string[]; type?: string[] }) {
  const need = formatNeed(next.need ?? selectedSlugs.value)
  const type = (next.type ?? types.value).join('|') || undefined
  // Replace, not push: toggling a chip should not fill the back button with states.
  router.replace({ query: { ...(need && { need }), ...(type && { type }) } })
}
const toggle = (slug: string) =>
  setQuery({
    need: selectedSlugs.value.includes(slug)
      ? selectedSlugs.value.filter((s) => s !== slug)
      : [...selectedSlugs.value, slug],
  })
const add = (slug: string) => !selectedSlugs.value.includes(slug) && setQuery({ need: [...selectedSlugs.value, slug] })
const toggleType = (t: string) =>
  setQuery({ type: types.value.includes(t) ? types.value.filter((x) => x !== t) : [...types.value, t] })
const reset = () => router.replace({ query: {} })

const typeOptions = computed(() => [...new Set(partners.value.flatMap((p) => p.category))].sort())
const matches = computed(() => matchPartners(partners.value, { services: selectedIds.value, categories: types.value }))
const serviceNames = computed(() => new Map(services.value.map((s) => [s.id, s.name])))
const servicesOf = (p: PartnerListItem) =>
  p.serviceIds.filter((id) => serviceNames.value.has(id)).map((id) => ({ id, name: serviceNames.value.get(id)! }))

const headline = computed(() => {
  const n = matches.value.length
  const who = `${n} ${n === 1 ? 'partner' : 'partners'}`
  if (!selected.value.length) return types.value.length ? `${who} of this type` : `All ${who}`
  const names = selected.value.map((s) => s.name)
  const list = names.length > 2 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names.join(' or ')
  return `${who} offering ${list}`
})

useHead({ titleTemplate: '%s' })
useSeoMeta({
  title: computed(
    () =>
      (selected.value.length ? `Partners for ${selected.value.map((s) => s.name).join(', ')}` : 'Find a partner') +
      ' | SO-TIER',
  ),
  description:
    'Say what you’re looking for, such as site selection, incentives and capital or workforce, and see every Southern Tier organization that can help.',
})

const failed = computed(() => !!servicesError.value || !!partnersError.value)
const retry = () => Promise.all([refreshServices(), refreshPartners()])
const resultsRef = ref<HTMLElement | null>(null)
</script>

<template>
  <div class="flex flex-col pb-8">
    <AppPageHeader eyebrow="Partners" size="md">
      <template #title>Find the right help</template>
      Eight counties of economic developers, chambers, planners and more. Tell us what you’re looking for and we’ll show
      everyone who offers it.
    </AppPageHeader>

    <div class="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12">
      <AppEmpty
        v-if="failed"
        icon="cloud-off"
        title="We couldn’t load the partners"
        description="The content service didn’t answer. Please try again."
      >
        <AppButton variant="default" @click="retry">Try again</AppButton>
      </AppEmpty>

      <template v-else>
        <div class="space-y-6">
          <PartnersNeedPicker
            :services="services"
            :selected="selectedSlugs"
            @toggle="toggle"
            @clear="setQuery({ need: [] })"
          />
          <PartnersAsk :selected="selectedSlugs" @add="add" />
        </div>

        <div v-if="typeOptions.length > 1" class="mt-8">
          <h2 class="eyebrow mb-3 text-accent-ink">Type of organization</h2>
          <ul class="flex flex-wrap gap-2" aria-label="Type of organization">
            <li v-for="t in typeOptions" :key="t">
              <button
                type="button"
                :aria-pressed="types.includes(t)"
                class="ios-press inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm ring-1 transition-colors focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
                :class="
                  types.includes(t)
                    ? 'bg-foreground font-bold text-background ring-foreground'
                    : 'bg-surface-raised ring-border hover:ring-foreground/40'
                "
                @click="toggleType(t)"
              >
                {{ t }}
              </button>
            </li>
          </ul>
        </div>

        <section ref="resultsRef" class="mt-10" aria-labelledby="partner-results">
          <div class="mb-4 flex items-end justify-between gap-4">
            <h2 id="partner-results" class="font-regular text-xl md:text-2xl" role="status" aria-live="polite">
              {{ headline }}
            </h2>
            <button
              v-if="selected.length || types.length"
              type="button"
              class="shrink-0 rounded-full px-3 py-2 text-sm font-bold text-ink-muted hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
              @click="reset"
            >
              Reset
            </button>
          </div>

          <ul
            v-if="status === 'pending' && !partners.length"
            class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
          >
            <li v-for="n in 6" :key="n"><AppSkeleton shape="card" /></li>
          </ul>
          <ul v-else-if="matches.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <li v-for="m in matches" :key="m.partner.id">
              <PartnersCard
                :partner="m.partner"
                :services="servicesOf(m.partner)"
                :selected="selectedIds"
                :hits="m.hits"
                :asked="selectedIds.length"
              />
            </li>
          </ul>
          <AppEmpty
            v-else
            icon="search-x"
            title="No partners match all of that"
            description="Try removing a type of organization, or choose fewer services."
          >
            <AppButton variant="default" @click="reset">Start over</AppButton>
          </AppEmpty>
        </section>
      </template>
    </div>

    <AppNextStep
      title="Not sure what you need?"
      description="Tell us about your plans and we’ll point you to the right person. Or list your own organization and reach people looking for what you offer."
      :actions="[
        { label: 'Ask a question', to: '/search', variant: 'brand' },
        { label: 'Create an account', to: '/manage', variant: 'outline' },
      ]"
    />
  </div>
</template>
