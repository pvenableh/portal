<script setup lang="ts">
import type { PartnerListItem } from '#shared/home'

/**
 * PartnersCard: one organization in the finder. The name links to its page (the whole card is the hit area); website,
 * phone and email are separate 44px buttons above it. `services` are the names to show, and `selected` the ids the
 * visitor asked for, drawn filled so "why is this here" is clear. `hits` of `asked` says how many of them match.
 */
const props = defineProps<{
  partner: PartnerListItem
  services: { id: string; name: string }[]
  selected?: string[]
  hits?: number
  asked?: number
}>()

const assetUrl = useAssetUrl()
const logo = computed(() => (props.partner.logo ? assetUrl(props.partner.logo, 'medium') : ''))
const ordered = computed(() => {
  const sel = new Set(props.selected ?? [])
  return [...props.services].sort((a, b) => Number(sel.has(b.id)) - Number(sel.has(a.id)))
})
const contacts = computed(
  () =>
    [
      props.partner.website && {
        icon: 'globe',
        label: `Website for ${props.partner.name}`,
        href: props.partner.website,
        external: true,
      },
      props.partner.phone && { icon: 'phone', label: `Call ${props.partner.name}`, href: `tel:${props.partner.phone}` },
      props.partner.email && {
        icon: 'mail',
        label: `Email ${props.partner.name}`,
        href: `mailto:${props.partner.email}`,
      },
    ].filter(Boolean) as { icon: string; label: string; href: string; external?: boolean }[],
)
</script>

<template>
  <article
    class="card-surface group relative flex h-full flex-col gap-4 p-5 transition-transform duration-[var(--duration-base)] focus-within:ring-2 focus-within:ring-ring/60 hover:-translate-y-0.5"
  >
    <div class="flex items-start gap-4">
      <div
        class="grid size-16 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-control)] bg-white ring-1 ring-black/5"
      >
        <img
          v-if="logo"
          :src="logo"
          alt=""
          loading="lazy"
          width="64"
          height="64"
          class="size-full object-contain p-1.5"
        />
        <Icon v-else name="lucide:building-2" class="size-7 text-brand-grey" aria-hidden="true" />
      </div>
      <div class="min-w-0">
        <h3 class="text-base leading-snug font-bold">
          <NuxtLink
            v-if="partner.slug"
            :to="`/partners/${partner.slug}`"
            class="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {{ partner.name }}
          </NuxtLink>
          <template v-else>{{ partner.name }}</template>
        </h3>
        <p class="mt-0.5 text-xs text-ink-muted">
          {{ [partner.category.join(' · '), partner.city].filter(Boolean).join(' · ') }}
        </p>
      </div>
    </div>

    <p v-if="asked && asked > 1 && hits" class="eyebrow text-accent-ink">Offers {{ hits }} of your {{ asked }}</p>
    <p v-if="partner.summary" class="line-clamp-3 text-sm text-ink-muted">{{ partner.summary }}</p>

    <ul v-if="ordered.length" class="flex flex-wrap gap-1.5" aria-label="Services">
      <li
        v-for="s in ordered"
        :key="s.id"
        class="rounded-full px-2.5 py-1 text-xs"
        :class="
          selected?.includes(s.id) ? 'bg-brand-aqua font-bold text-brand-navy' : 'bg-foreground/[0.07] text-ink-muted'
        "
      >
        {{ s.name }}
      </li>
    </ul>

    <div v-if="contacts.length" class="relative z-10 mt-auto flex gap-1 pt-1">
      <a
        v-for="c in contacts"
        :key="c.icon"
        :href="c.href"
        :target="c.external ? '_blank' : undefined"
        :rel="c.external ? 'noopener' : undefined"
        :aria-label="c.label"
        class="ios-press grid size-11 place-items-center rounded-full text-ink-muted hover:bg-foreground/[0.07] hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none"
      >
        <Icon :name="`lucide:${c.icon}`" class="size-5" aria-hidden="true" />
      </a>
    </div>
  </article>
</template>
