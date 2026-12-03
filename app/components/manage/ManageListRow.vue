<script setup lang="ts">
/**
 * ManageListRow: one row of a Manage list (inside an `ios-group` <ul>): kind icon, title, a line of detail, status pill.
 * At least 44px tall. A link by default; with `selectable` the whole row is a checkbox instead.
 *
 *   <li><ManageListRow kind="event" title="Open House" meta="Event · Dec 3" status="in_review" to="/manage/…" /></li>
 *   <li><ManageListRow … selectable :selected="on" @toggle="on = !on" /></li>
 *
 * `note` shows one line under the detail (a return note). `imported` is the small "Imported · <provider>" mark of an
 * event a connection brought in (`importedMark(item)`). Slot: trailing (before the chevron).
 */
import type { ManageKind } from '#shared/utils/manage'

const props = defineProps<{
  kind: ManageKind
  title: string
  meta?: string
  status?: string
  returned?: boolean
  note?: string | null
  imported?: string | null
  to?: string
  selectable?: boolean
  selected?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{ toggle: [] }>()
const firstLine = computed(
  () =>
    props.note
      ?.split('\n')
      .find((l) => l.trim())
      ?.trim() ?? '',
)
const body = computed(() => ({
  kind: props.kind,
  title: props.title,
  meta: props.meta,
  status: props.status,
  returned: props.returned,
  imported: props.imported,
  firstLine: firstLine.value,
}))
const row = 'ios-press flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left hover:bg-foreground/[0.03]'
</script>

<template>
  <button
    v-if="props.selectable"
    type="button"
    role="checkbox"
    :aria-checked="!!props.selected"
    :disabled="props.disabled && !props.selected"
    :class="[row, 'disabled:opacity-50', props.selected && 'bg-brand-aqua/10 hover:bg-brand-aqua/15']"
    @click="emit('toggle')"
  >
    <span
      class="grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors"
      :class="
        props.selected
          ? 'border-brand-navy bg-brand-navy text-white dark:border-brand-aqua dark:bg-brand-aqua dark:text-brand-navy'
          : 'border-foreground/25'
      "
      aria-hidden="true"
    >
      <Icon v-if="props.selected" name="lucide:check" class="size-4" />
    </span>
    <ManageListRowBody v-bind="body" />
  </button>
  <NuxtLink v-else-if="props.to" :to="props.to" :class="row">
    <ManageListRowBody v-bind="body" />
    <slot name="trailing" />
    <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
  </NuxtLink>
  <div v-else :class="row">
    <ManageListRowBody v-bind="body" />
    <slot name="trailing" />
  </div>
</template>
