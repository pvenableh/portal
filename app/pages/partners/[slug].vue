<script setup lang="ts">
import type { PartnerDetail } from '#shared/home'

/**
 * /partners/<slug>: one organization. Logo, what they do, the services they offer (each links back into the finder),
 * ways to get in touch, where they are, and what they have coming up. An unknown or unpublished slug is a 404.
 */
const route = useRoute()
const slug = String(route.params.slug)
const { data: partner, error } = await useFetch<PartnerDetail>(`/api/partners/${slug}`)
if (error.value || !partner.value) {
  throw createError({
    statusCode: error.value?.statusCode === 404 ? 404 : (error.value?.statusCode ?? 404),
    statusMessage:
      error.value?.statusCode === 404 || !error.value ? 'Partner not found' : 'We couldn’t load this partner',
    fatal: true,
  })
}

const assetUrl = useAssetUrl()
const p = computed(() => partner.value!)
const logo = computed(() => (p.value.logo ? assetUrl(p.value.logo, 'medium') : ''))
const addressLines = computed(() => {
  const a = p.value.address
  return [a.line1, a.line2, [a.city, [a.state, a.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')].filter(
    Boolean,
  ) as string[]
})
const directions = computed(() =>
  addressLines.value.length
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.value.name, ...addressLines.value].join(', '))}`
    : '',
)
const fmtDate = (d: string) =>
  new Date(d.replace(/-/g, '/')).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

useHead({ titleTemplate: '%s' })
useSeoMeta({
  title: () => `${p.value.name} | SO-TIER Partners`,
  description: () =>
    p.value.summary ?? `${p.value.name}: a Southern Tier partner. Services, contact details and upcoming events.`,
  ogTitle: () => p.value.name,
  ogDescription: () => p.value.summary ?? `${p.value.name} on SO-TIER`,
  ogImage: () => logo.value || undefined,
})
useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: () =>
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: p.value.name,
          url: p.value.website ?? undefined,
          telephone: p.value.phone ?? undefined,
          email: p.value.email ?? undefined,
          logo: logo.value || undefined,
        }),
    },
  ],
})
</script>

<template>
  <div class="flex flex-col pb-8">
    <header
      class="relative isolate bg-brand-navy px-4 pt-[calc(var(--header-h)+var(--safe-top)+2rem)] pb-10 text-white md:px-8 md:pb-14"
    >
      <div
        class="absolute inset-0 -z-10 opacity-60"
        style="background: radial-gradient(60% 90% at 85% 0%, rgb(0 255 255 / 0.25), transparent 70%)"
        aria-hidden="true"
      />
      <div class="mx-auto w-full max-w-6xl">
        <nav aria-label="Breadcrumb" class="mb-5 text-sm">
          <NuxtLink to="/partners" class="inline-flex min-h-11 items-center gap-1 text-white/80 hover:text-white">
            <Icon name="lucide:arrow-left" class="size-4" aria-hidden="true" />
            All partners
          </NuxtLink>
        </nav>
        <div class="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div
            class="grid size-24 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-card)] bg-white md:size-28"
          >
            <img v-if="logo" :src="logo" :alt="`${p.name} logo`" class="size-full object-contain p-2" />
            <Icon v-else name="lucide:building-2" class="size-10 text-brand-grey" aria-hidden="true" />
          </div>
          <div>
            <p v-if="p.category.length" class="eyebrow text-brand-aqua">{{ p.category.join(' · ') }}</p>
            <h1 class="mt-1 font-light text-[clamp(1.75rem,5vw,3rem)] leading-tight">{{ p.name }}</h1>
          </div>
        </div>
      </div>
    </header>

    <div class="mx-auto grid w-full max-w-6xl gap-10 px-4 py-8 md:px-8 md:py-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="space-y-10">
        <section v-if="p.descriptionHtml" aria-labelledby="about">
          <h2 id="about" class="eyebrow mb-3 text-accent-ink">About</h2>
          <!-- eslint-disable-next-line vue/no-v-html -- cleaned on the server (cleanRichText: an allowlist of simple tags) -->
          <div class="prose-partner space-y-3 text-base leading-relaxed" v-html="p.descriptionHtml" />
        </section>

        <section v-if="p.services.length" aria-labelledby="services">
          <h2 id="services" class="eyebrow mb-3 text-accent-ink">How they can help</h2>
          <ul class="flex flex-wrap gap-2">
            <li v-for="s in p.services" :key="s.id">
              <NuxtLink
                :to="{ path: '/partners', query: { need: s.slug } }"
                class="ios-press inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-raised px-4 py-2 text-sm ring-1 ring-border hover:ring-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
              >
                {{ s.name }}
                <Icon name="lucide:arrow-right" class="size-4 text-ink-muted" aria-hidden="true" />
              </NuxtLink>
            </li>
          </ul>
          <p class="mt-3 text-sm text-ink-muted">Choose a service to see everyone who offers it.</p>
        </section>

        <section v-if="p.events.length" aria-labelledby="events">
          <h2 id="events" class="eyebrow mb-3 text-accent-ink">Upcoming events</h2>
          <ul class="space-y-3">
            <li v-for="e in p.events" :key="e.id" class="card-surface flex items-start gap-4 p-4">
              <p class="w-16 shrink-0 text-center text-sm leading-tight font-bold text-accent-ink">
                {{ fmtDate(e.date) }}
              </p>
              <div class="min-w-0">
                <p class="font-bold">{{ e.title }}</p>
                <p v-if="e.time || e.location" class="text-sm text-ink-muted">
                  {{ [e.time, e.location].filter(Boolean).join(' · ') }}
                </p>
                <a
                  v-if="e.link"
                  :href="e.link"
                  target="_blank"
                  rel="noopener"
                  class="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold hover:underline"
                >
                  Event details
                  <Icon name="lucide:external-link" class="size-4" aria-hidden="true" />
                </a>
              </div>
            </li>
          </ul>
          <NuxtLink to="/events" class="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-bold hover:underline">
            All regional events
            <Icon name="lucide:arrow-right" class="size-4" aria-hidden="true" />
          </NuxtLink>
        </section>

        <section v-if="p.opportunities.length" aria-labelledby="opps">
          <h2 id="opps" class="eyebrow mb-3 text-accent-ink">Development opportunities</h2>
          <ul class="grid gap-3 sm:grid-cols-2">
            <li v-for="o in p.opportunities" :key="o.id">
              <AppCard :to="`/development-opportunities/${o.slug}`" class="h-full">
                <p class="font-bold">{{ o.title }}</p>
                <p class="mt-1 text-sm text-ink-muted">{{ [o.type, o.city].filter(Boolean).join(' · ') }}</p>
              </AppCard>
            </li>
          </ul>
        </section>
      </div>

      <aside class="space-y-4 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start" aria-label="Contact">
        <div class="card-surface space-y-4 p-5">
          <h2 class="eyebrow text-accent-ink">Get in touch</h2>
          <div class="flex flex-col gap-2">
            <AppButton v-if="p.website" :to="p.website" external variant="brand" size="lg" class="justify-center">
              <Icon name="lucide:globe" class="size-4" aria-hidden="true" />
              Visit website
            </AppButton>
            <AppButton
              v-if="p.phone"
              :to="`tel:${p.phone}`"
              external
              variant="outline"
              size="lg"
              class="justify-center"
            >
              <Icon name="lucide:phone" class="size-4" aria-hidden="true" />
              {{ p.phone }}
            </AppButton>
            <AppButton
              v-if="p.email"
              :to="`mailto:${p.email}`"
              external
              variant="outline"
              size="lg"
              class="justify-center"
            >
              <Icon name="lucide:mail" class="size-4" aria-hidden="true" />
              Email
            </AppButton>
            <p v-if="!p.website && !p.phone && !p.email" class="text-sm text-ink-muted">No contact details yet.</p>
          </div>
          <div v-if="addressLines.length">
            <h3 class="eyebrow mb-1 text-ink-muted">Address</h3>
            <address class="text-sm not-italic">
              <span v-for="line in addressLines" :key="line" class="block">{{ line }}</span>
            </address>
            <a
              :href="directions"
              target="_blank"
              rel="noopener"
              class="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold hover:underline"
            >
              Get directions
              <Icon name="lucide:external-link" class="size-4" aria-hidden="true" />
            </a>
          </div>
          <PartnersMap v-if="p.coordinates" :coordinates="p.coordinates" :name="p.name" />
        </div>
      </aside>
    </div>

    <AppNextStep
      title="Looking for something else?"
      description="See every organization that offers the help you need, or ask a question and we’ll point you to the right place."
      :actions="[
        { label: 'Browse all partners', to: '/partners', variant: 'brand' },
        { label: 'Ask a question', to: '/search', variant: 'outline' },
      ]"
    />
  </div>
</template>

<style>
.prose-partner ul {
  list-style: disc;
  padding-left: 1.25rem;
}
.prose-partner ol {
  list-style: decimal;
  padding-left: 1.25rem;
}
.prose-partner a {
  text-decoration: underline;
  font-weight: 700;
}
.prose-partner h2,
.prose-partner h3 {
  font-weight: 700;
  margin-top: 1rem;
}
</style>
