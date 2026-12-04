<script setup lang="ts">
/**
 * ManageWelcome: the Getting started card above the overview's inbox (docs/manage-guides-plan.md §6). A solid AppCard
 * (never glass): one sentence on what Manage is with a link to the welcome guide, then a checklist from
 * `gettingStarted(who)` (rules in utils/guideProgress.ts). "Hide this" closes it; doing every row that isn't optional
 * retires it too. Help → Start here keeps the same content.
 *
 * It renders nothing until this device's progress is read (after mount), so the server and first client render agree
 * and a person who closed it never sees it flash.
 *
 *   <ManageWelcome :user-id="me.id" :who="guideReader(me, org)" :first-name="me.firstName" :items="items.length" />
 *
 * `rowHref` and `guideHref` are for the styleguide mock: return null from `rowHref` to make a row a button that only
 * marks itself opened.
 */
import type { GuideReader, GuideSlug } from '#shared/guides'
import { canRead, guide } from '#shared/guides'
import { OPENED_ROWS, welcomeRetired, welcomeRows, type WelcomeRow } from '~/utils/guideProgress'

const props = withDefaults(
  defineProps<{
    userId: string
    who: GuideReader
    firstName?: string | null
    items: number
    rowHref?: (row: WelcomeRow) => string | null
    guideHref?: (slug: GuideSlug) => string
  }>(),
  {
    firstName: null,
    rowHref: (row: WelcomeRow) => row.to,
    guideHref: (slug: GuideSlug) => `/manage/help/${slug}`,
  },
)

const { ready, progress, markOpened, close } = useGuideProgress(() => props.userId)
const rows = computed(() => welcomeRows(props.who, { firstName: props.firstName, items: props.items }, progress.value))
const shown = computed(() => ready.value && !welcomeRetired(rows.value, progress.value))
const welcome = computed(() => {
  const g = guide('welcome')
  return g && canRead(g, props.who) ? g : null
})
const doneCount = computed(() => rows.value.filter((r) => r.done).length)
const uid = useId()
const NuxtLink = resolveComponent('NuxtLink')

function opened(row: WelcomeRow) {
  if (OPENED_ROWS.includes(row.id)) markOpened(row.id)
}
</script>

<template>
  <AppCard v-if="shown" as="section" padding="none" :aria-labelledby="`${uid}-h`">
    <div class="flex items-start justify-between gap-3 px-5 pt-5">
      <div class="flex min-w-0 flex-col gap-1">
        <h2 :id="`${uid}-h`" class="font-regular text-lg leading-snug">Getting started</h2>
        <p class="text-sm leading-relaxed text-ink-muted">
          Manage is where you send events, listings and stories to SO-TIER and keep your organization’s page up to date.
          <NuxtLink v-if="welcome" :to="guideHref(welcome.slug)" class="font-bold text-accent-ink underline">
            How Manage works
          </NuxtLink>
        </p>
      </div>
      <AppButton variant="ghost" size="sm" class="-mt-1 -mr-2 min-h-11 shrink-0 text-ink-muted" @click="close">
        Hide this
      </AppButton>
    </div>

    <p class="sr-only" aria-live="polite">{{ doneCount }} of {{ rows.length }} done.</p>
    <ul class="mt-3 mb-2 divide-y divide-border/60" role="list">
      <li v-for="row in rows" :key="row.id" class="flex items-center gap-1 pr-2 pl-5">
        <component
          :is="rowHref(row) ? NuxtLink : 'button'"
          :to="rowHref(row) ?? undefined"
          :type="rowHref(row) ? undefined : 'button'"
          class="ios-press flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2 text-left"
          @click="opened(row)"
        >
          <Icon
            :name="row.done ? 'lucide:circle-check' : 'lucide:circle'"
            class="size-5 shrink-0"
            :class="row.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink-muted/60'"
            aria-hidden="true"
          />
          <span class="min-w-0 flex-1">
            <span :class="row.done ? 'text-ink-muted' : 'font-regular'">{{ row.label }}</span>
            <span v-if="row.optional" class="ml-1.5 text-xs text-ink-muted">Optional</span>
            <span class="sr-only">{{ row.done ? ', done' : ', not done yet' }}</span>
          </span>
          <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </component>
        <NuxtLink
          v-if="row.guideTitle"
          :to="guideHref(row.guide)"
          class="ios-press grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:text-foreground"
          :aria-label="`Guide: ${row.guideTitle}`"
          :title="row.guideTitle"
        >
          <Icon name="lucide:book-open" class="size-4.5" aria-hidden="true" />
        </NuxtLink>
      </li>
    </ul>
  </AppCard>
</template>
