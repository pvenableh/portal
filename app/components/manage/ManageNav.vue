<script setup lang="ts">
/**
 * ManageNav: the workspace's own navigation, a second level under the site's header (which never changes). Fed by
 * manageNav() for the signed-in person (roles and organization from useManage's state). One component, two layouts:
 *
 *   - from lg, a sticky left rail (15rem, solid surface): the organization switcher on top for people with more than one
 *     organization, then the entries under small group labels, Review with the queue count;
 *   - below lg, a sticky strip of pills under the site header that scrolls sideways, keeps the current pill in view,
 *     slides away while the page scrolls down and comes back on scroll up (it stays put under reduced motion).
 *
 * ManageFrame places it, once for all of /manage (pages/manage.vue), so it is not re-created when the page changes: the
 * strip keeps its sideways scroll and glides to the new current pill. Its root is `display: contents`, so the strip
 * sticks within the whole frame and the rail sits in the frame's first column. The styleguide shows one layout at a time
 * with mock data, and both (by breakpoint) in its frame demo, where a click emits `select` instead of navigating:
 *   <ManageNav />                                                       in ManageFrame
 *   <ManageNav layout="rail" :items="…" :partners="…" :badges="{ review: 3 }" current="/manage/review" />
 *   <ManageNav :items="…" :current="path" @select="go" />               (styleguide frame demo)
 */
import type { ManagePartnerLink, ReviewQueueItem } from '#shared/types/manage'
import type { ManageNavBadge, ManageNavItem } from '#shared/utils/navigation'

const props = defineProps<{
  /** Only one layout, not sticky (styleguide). Default: both, by breakpoint. */
  layout?: 'rail' | 'strip'
  /** Mock entries (styleguide). Default: manageNav() for the signed-in person. */
  items?: ManageNavItem[]
  partners?: ManagePartnerLink[]
  badges?: Partial<Record<ManageNavBadge, number>>
  /** The path treated as current (styleguide). Default: the route's. */
  current?: string
}>()
const emit = defineEmits<{ select: [to: string] }>()

const preview = computed(() => !!props.items)
const route = useRoute()
const me = useManageMe()
const chosen = useChosenOrg()

// The Review count: the same request (and key) as the overview's staff card, so a page that shows both fetches once.
const queue = props.items
  ? null
  : await useFetch<ReviewQueueItem[]>('/api/manage/review', {
      key: 'manage-queue-count',
      default: () => [],
      immediate: !!me.value?.staff,
    })

const partners = computed(() => props.partners ?? me.value?.partners ?? [])
const org = computed(() => partners.value.find((p) => p.id === chosen.value) ?? partners.value[0] ?? null)
const entries = computed(
  () => props.items ?? manageNav({ staff: me.value?.staff, admin: me.value?.admin, org: org.value?.id }),
)
const groups = computed(() => manageNavGroups(entries.value))
const path = computed(() => props.current ?? route.path)
const isCurrent = (to: string) => isManageActive(to, path.value)
const counts = computed<Partial<Record<ManageNavBadge, number>>>(
  () => props.badges ?? { review: queue?.data.value?.length ?? 0 },
)
const count = (item: ManageNavItem) => (item.badge ? (counts.value[item.badge] ?? 0) : 0)

// The strip: keep the current pill in view (sideways only; the page itself does not move).
const strip = ref<HTMLElement | null>(null)
function revealCurrent(smooth = false) {
  const el = strip.value
  const pill = el?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!el || !pill) return
  const left = pill.offsetLeft - (el.clientWidth - pill.offsetWidth) / 2
  el.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' })
}
onMounted(() => revealCurrent())
watch(path, () => nextTick(() => revealCurrent(true)))

// The strip slides away on scroll down and back on scroll up (not in a single-layout preview, not under reduced motion).
// A new page brings it back, and the window's jump to the new page's spot (made while the pages slide) does not count
// as scrolling: scroll is ignored until the slide is over.
const hidden = ref(false)
if (import.meta.client && !props.layout) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { y } = useWindowScroll()
  let last = y.value
  let settleUntil = 0
  watch(y, (now) => {
    if (performance.now() < settleUntil) {
      last = now
      return
    }
    const delta = now - last
    if (Math.abs(delta) < 6) return
    hidden.value = !reduced.value && delta > 0 && now > 120
    last = now
  })
  watch(path, () => {
    hidden.value = false
    settleUntil = performance.now() + 600
  })
}

function pick(event: MouseEvent, to: string) {
  if (!preview.value) return
  event.preventDefault()
  emit('select', to)
}

const show = (which: 'rail' | 'strip') => !props.layout || props.layout === which
</script>

<template>
  <div class="contents">
    <!-- Below lg: the strip. -->
    <nav
      v-if="show('strip')"
      aria-label="Manage"
      class="bg-background"
      :data-page-chrome="layout ? undefined : ''"
      :class="[
        layout
          ? 'overflow-hidden rounded-[var(--radius-card)] ring-1 ring-border'
          : 'sticky top-[calc(var(--header-h)+var(--safe-top)-0.5rem)] z-30 -mx-4 mb-6 transition-transform duration-[var(--duration-slow)] ease-[var(--ease-ios)] motion-reduce:transition-none md:-mx-6 lg:hidden',
        hidden && '-translate-y-[calc(100%+var(--header-h)+var(--safe-top))]',
      ]"
    >
      <ul
        ref="strip"
        class="manage-strip flex snap-x scroll-px-4 items-center gap-1.5 overflow-x-auto overscroll-x-contain px-4 py-2 md:px-6"
      >
        <li v-for="item in entries" :key="item.to" class="shrink-0 snap-start">
          <NuxtLink
            v-haptic
            :to="preview ? undefined : item.to"
            :href="preview ? '#' : undefined"
            class="ios-press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap ring-1 transition-colors"
            :class="
              isCurrent(item.to)
                ? 'bg-foreground text-background ring-foreground'
                : 'bg-surface-raised text-foreground ring-border hover:bg-foreground/[0.05]'
            "
            :aria-current="isCurrent(item.to) ? 'page' : undefined"
            @click="pick($event, item.to)"
          >
            <Icon :name="`lucide:${item.icon}`" class="size-4" />
            {{ item.short ?? item.label }}
            <span
              v-if="count(item)"
              class="grid h-5 min-w-5 place-items-center rounded-full bg-brand-aqua px-1.5 text-xs font-bold text-brand-navy"
            >
              {{ count(item) }}
              <span class="sr-only">waiting</span>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </nav>

    <!-- From lg: the rail. -->
    <aside v-if="show('rail')" :class="layout ? 'w-60' : 'hidden lg:block'">
      <nav
        aria-label="Manage"
        class="card-surface flex flex-col gap-4 p-3"
        :class="
          !layout &&
          'sticky top-[calc(var(--header-h)+var(--safe-top)+1.5rem)] max-h-[calc(100dvh-var(--header-h)-var(--safe-top)-3rem)] overflow-y-auto'
        "
      >
        <ManageOrgSwitcher
          v-if="partners.length > 1"
          :current="org?.id ?? null"
          :partners="partners"
          :preview="preview"
          block
        />
        <div v-for="g in groups" :key="g.group" class="flex flex-col gap-0.5">
          <p class="px-3 pb-1 text-xs text-ink-muted">{{ g.group }}</p>
          <NuxtLink
            v-for="item in g.items"
            :key="item.to"
            :to="preview ? undefined : item.to"
            :href="preview ? '#' : undefined"
            class="ios-press flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors"
            :class="
              isCurrent(item.to)
                ? 'bg-foreground/[0.07] text-foreground'
                : 'text-ink-muted hover:bg-foreground/[0.04] hover:text-foreground'
            "
            :aria-current="isCurrent(item.to) ? 'page' : undefined"
            @click="pick($event, item.to)"
          >
            <Icon
              :name="`lucide:${item.icon}`"
              class="size-[18px] shrink-0"
              :class="isCurrent(item.to) && 'text-accent-ink'"
            />
            <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
            <span
              v-if="count(item)"
              class="grid h-5 min-w-5 place-items-center rounded-full bg-brand-aqua px-1.5 text-xs font-bold text-brand-navy"
            >
              {{ count(item) }}
              <span class="sr-only">waiting</span>
            </span>
          </NuxtLink>
        </div>
      </nav>
    </aside>
  </div>
</template>

<style scoped>
.manage-strip {
  scrollbar-width: none;
}
.manage-strip::-webkit-scrollbar {
  display: none;
}
</style>
