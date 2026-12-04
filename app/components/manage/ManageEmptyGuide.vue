<script setup lang="ts">
/**
 * ManageEmptyGuide: the one link to a guide inside an empty list's AppEmpty (docs/manage-guides-plan.md §5, "Empty
 * states"). Renders nothing unless this person may read the guide (not a stub, not above their role).
 *   <AppEmpty …><ManageEmptyGuide slug="connect-calendar" /></AppEmpty>
 * `who` and `href` are for the styleguide mocks (default: the signed-in person, /manage/help/<slug>).
 */
import type { GuideReader, GuideSlug } from '#shared/guides'
import { canRead, guide } from '#shared/guides'

const props = withDefaults(defineProps<{ slug: GuideSlug; who?: GuideReader; href?: string }>(), {
  who: undefined,
  href: undefined,
})
const signedIn = useGuideReader()
const g = computed(() => {
  const found = guide(props.slug)
  return found && canRead(found, props.who ?? signedIn.value) ? found : null
})
</script>

<template>
  <NuxtLink
    v-if="g"
    :to="props.href ?? `/manage/help/${g.slug}`"
    class="ios-press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-accent-ink hover:underline"
  >
    <Icon name="lucide:book-open" class="size-4 shrink-0" aria-hidden="true" />
    <span>
      Read
      <span class="sr-only">the guide</span>
      “{{ g.title }}”
    </span>
  </NuxtLink>
</template>
