<script setup lang="ts">
/**
 * /styleguide-frame (hidden, noindex): the /manage frame with the real nested <NuxtPage>, for the transitions and the
 * column's height. pages/manage.vue needs a signed-in person; this is the same structure (ManageFrame, a nested
 * <NuxtPage> in its `data-page-frame` column, the page-slide plugin's transitions, async pages behind Nuxt's Suspense)
 * with mock pages of very different heights: Overview is short, Review several screens tall and slow to load, Submit
 * renders short and grows after its "data" arrives, Tabs changes height with a segmented control. e2e/frame.spec.ts
 * drives it.
 */
useSeoMeta({ title: 'Manage frame lab', robots: 'noindex, nofollow' })

const links = [
  { to: '/styleguide-frame', label: 'Overview' },
  { to: '/styleguide-frame/review', label: 'Review' },
  { to: '/styleguide-frame/submit', label: 'Submit' },
  { to: '/styleguide-frame/tabs', label: 'Tabs' },
]
</script>

<template>
  <ManageFrame>
    <template #nav>
      <nav
        aria-label="Lab"
        class="mb-6 flex gap-2 overflow-x-auto lg:sticky lg:top-24 lg:mb-0 lg:flex-col lg:self-start"
      >
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          :data-lab-link="l.label"
          class="rounded-full px-4 py-2 text-sm hover:bg-foreground/5"
          exact-active-class="bg-foreground/10 font-regular"
        >
          {{ l.label }}
        </NuxtLink>
      </nav>
    </template>
    <NuxtPage />
  </ManageFrame>
</template>
