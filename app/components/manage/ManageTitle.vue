<script setup lang="ts">
/**
 * ManageTitle: how a /manage page opens. Function first: an optional back link, a sentence-case title at regular
 * weight, one optional line of muted lead, and the page's actions (right on wide screens, below on phones). It sits on
 * the page background, inside ManagePage's content column; no hero, no `.dark` subtree.
 *   <ManageTitle title="Review" back="/manage">Approve or return what partners sent.<template #actions>…</template></ManageTitle>
 * Slots: default (lead), actions.
 *
 * It also renders the page's help button (ManageHelpButton, "How this page works"), so no page places it: after the
 * actions from md, beside the title on phones (so it never adds a row or pushes the actions down). It shows only when
 * the page has a guide this person may read. `:help="false"` leaves it out; the styleguide mocks pass
 * `{ guide, who, href }` to show a given guide.
 */
import type { Guide, GuideReader } from '#shared/guides'

const props = withDefaults(
  defineProps<{
    title: string
    back?: string
    help?: boolean | { guide: Guide | null; who?: GuideReader; href?: string }
  }>(),
  { back: undefined, help: true },
)
const slots = useSlots()
const helpProps = computed(() => (typeof props.help === 'object' ? props.help : {}))

// Below md the header is a two-column grid (the title and the help button share a row); every row is placed, so the
// button lines up with the title whether or not there is a back link. From md it is the original row of two blocks.
const rows = computed(() => {
  const titleRow = props.back ? 2 : 1
  const leadRow = titleRow + 1
  return { title: titleRow, lead: leadRow, actions: slots.default ? leadRow + 1 : leadRow }
})
</script>

<template>
  <header
    class="mb-6 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 md:mb-8 md:flex md:flex-row md:items-end md:justify-between md:gap-4"
  >
    <div class="contents md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-1.5">
      <NuxtLink
        v-if="back"
        :to="back"
        class="ios-press col-span-2 row-start-1 -ml-1 mb-1.5 inline-flex w-fit items-center gap-0.5 rounded-full px-1 py-1 text-sm text-ink-muted hover:text-foreground md:mb-0"
      >
        <Icon name="lucide:chevron-left" class="size-4" />
        Back
      </NuxtLink>
      <h1
        class="col-start-1 font-regular text-2xl leading-tight text-balance md:text-3xl"
        :style="{ gridRow: rows.title }"
      >
        {{ title }}
      </h1>
      <div
        v-if="$slots.default"
        class="col-span-2 mt-1.5 max-w-2xl text-ink-muted md:mt-0"
        :style="{ gridRow: rows.lead }"
      >
        <slot />
      </div>
    </div>
    <div class="contents md:flex md:max-w-[50%] md:flex-wrap md:items-center md:justify-end md:gap-2">
      <div
        v-if="$slots.actions"
        class="col-span-2 mt-4 flex flex-wrap items-center gap-2 md:mt-0 md:contents"
        :style="{ gridRow: rows.actions }"
      >
        <slot name="actions" />
      </div>
      <ManageHelpButton
        v-if="help !== false"
        v-bind="helpProps"
        class="col-start-2 -my-[7px] -mr-2.5 self-start md:my-0 md:mr-0"
        :style="{ gridRow: rows.title }"
      />
    </div>
  </header>
</template>
