<script setup lang="ts">
/**
 * ManageHelpButton: "How this page works" (docs/manage-guides-plan.md §5). A ghost icon button that opens the guide for
 * this page (`guideForPath`) in an AppSheet (a bottom sheet on phones, a dialog from md), rendered by ManageGuide, with
 * "Open in Help" at the foot. No guide for the page, a stub, or one above the person's role: nothing renders.
 * ManageTitle renders it on every /manage page; pages don't place it themselves.
 *   <ManageHelpButton />                                                  the current page, the signed-in person
 *   <ManageHelpButton :guide="g" :who="who" :href="`/styleguide-frame/…`" />   a given guide (the styleguide mocks)
 */
import type { Guide, GuideReader } from '#shared/guides'
import { guideForPath } from '#shared/guides'

const props = withDefaults(defineProps<{ guide?: Guide | null; who?: GuideReader; href?: string }>(), {
  guide: undefined,
  who: undefined,
  href: undefined,
})

const route = useRoute()
const me = useManageMe()
const signedIn = useGuideReader()
const reader = computed(() => props.who ?? signedIn.value)
const shown = computed(() => (props.guide !== undefined ? props.guide : guideForPath(route.path, reader.value)))
const helpHref = computed(() => props.href ?? (shown.value ? `/manage/help/${shown.value.slug}` : '/manage/help'))

const open = ref(false)
const wide = useMediaQuery('(min-width: 768px)')
const button = ref<{ $el: HTMLElement } | null>(null)

watch(open, (value) => {
  if (value && shown.value) recordGuideRead(me.value?.id, shown.value.slug)
  // The sheet has no trigger of its own: give focus back to the button it was opened from.
  if (!value) setTimeout(() => button.value?.$el?.focus?.(), 0)
})
// A new page under the same button (params change, same component): close what belonged to the old one.
watch(
  () => route.path,
  () => (open.value = false),
)
</script>

<template>
  <div v-if="shown">
    <AppButton
      ref="button"
      variant="ghost"
      size="icon"
      class="size-11 text-ink-muted hover:text-foreground"
      aria-label="How this page works"
      aria-haspopup="dialog"
      @click="open = true"
    >
      <Icon name="lucide:circle-help" class="size-5" aria-hidden="true" />
    </AppButton>
    <AppSheet v-model:open="open" :title="shown.title" :description="shown.summary" :detents="[0.62, 0.92]">
      <!-- From md the dialog doesn't scroll itself: this does, and takes focus so the keyboard can scroll it. -->
      <div
        class="pt-2 md:-mx-1 md:max-h-[min(60vh,36rem)] md:overflow-y-auto md:rounded-sm md:px-1"
        :tabindex="wide ? 0 : undefined"
        :role="wide ? 'region' : undefined"
        :aria-label="wide ? shown.title : undefined"
      >
        <ManageGuide :guide="shown" :who="reader" :heading-level="3" />
      </div>
      <template #footer>
        <AppButton :to="helpHref" size="default" class="min-h-11 w-full md:w-auto" @click="open = false">
          <Icon name="lucide:book-open" class="size-4" aria-hidden="true" />
          Open in Help
        </AppButton>
      </template>
    </AppSheet>
  </div>
</template>
