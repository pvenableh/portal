<script setup lang="ts">
/**
 * /styleguide-frame (hidden, noindex): the /manage frame with the real nested <NuxtPage>, for the transitions, the
 * column's height and where the window lands. pages/manage.vue needs a signed-in person; this is the same structure
 * (ManageFrame, the real ManageNav with its sticky strip below lg and sticky rail from lg, a nested <NuxtPage> in the
 * `data-page-frame` column, the page-slide plugin's transitions, async pages behind Nuxt's Suspense) with mock pages of
 * very different heights: Overview is short, Review several screens tall and slow to load, Submit renders short and
 * grows after its "data" arrives, Tabs has a segmented control halfway down that changes the list's height, Queue copies
 * /manage/review (a segmented control at the top and filter chips, both kept in the query string with useQueryParam),
 * and Settings is a tall page at the end of the strip, off screen on a phone. e2e/frame.spec.ts drives it.
 *
 * ManageNav gets mock entries, so its links emit `select` instead of navigating; the lab navigates. The entries' `to` are
 * keys under /lab (ManageNav marks an entry current by path prefix, and every lab path starts with /styleguide-frame).
 */
import type { ManageNavItem } from '#shared/utils/navigation'

definePageMeta({ pageFrame: true })
useSeoMeta({ title: 'Manage frame lab', robots: 'noindex, nofollow' })

const PAGES = [
  { key: 'overview', path: '/styleguide-frame', label: 'Overview', icon: 'layout-dashboard', group: 'Work' },
  { key: 'review', path: '/styleguide-frame/review', label: 'Review', icon: 'inbox', group: 'Work' },
  { key: 'submit', path: '/styleguide-frame/submit', label: 'Submit', icon: 'square-pen', group: 'Work' },
  { key: 'tabs', path: '/styleguide-frame/tabs', label: 'Tabs', icon: 'columns-2', group: 'Organization' },
  { key: 'queue', path: '/styleguide-frame/queue', label: 'Queue', icon: 'list-checks', group: 'Staff' },
  { key: 'settings', path: '/styleguide-frame/settings', label: 'Settings', icon: 'settings', group: 'You' },
] as const

const items: ManageNavItem[] = PAGES.map((p) => ({
  to: `/lab/${p.key}`,
  label: p.label,
  icon: p.icon,
  group: p.group,
  description: '',
}))

const route = useRoute()
const current = computed(() => `/lab/${PAGES.find((p) => p.path === route.path)?.key ?? 'overview'}`)

function go(to: string) {
  const page = PAGES.find((p) => `/lab/${p.key}` === to)
  if (page) navigateTo(page.path)
}
</script>

<template>
  <ManageFrame>
    <template #nav>
      <ManageNav :items="items" :current="current" @select="go" />
    </template>
    <NuxtPage />
  </ManageFrame>
</template>
