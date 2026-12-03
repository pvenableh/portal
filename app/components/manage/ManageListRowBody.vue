<script setup lang="ts">
/** The inside of a ManageListRow (icon, text, status). Not used on its own. */
import { KIND_LABEL, type ManageKind } from '#shared/utils/manage'

const props = defineProps<{
  kind: ManageKind
  title: string
  meta?: string
  status?: string
  returned?: boolean
  imported?: string | null
  firstLine?: string
}>()
</script>

<template>
  <span
    class="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/[0.06] text-ink-muted"
    aria-hidden="true"
  >
    <Icon :name="`lucide:${KIND_LABEL[props.kind].icon}`" class="size-5" />
  </span>
  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
    <span class="truncate font-regular">{{ props.title }}</span>
    <!-- Phones: the status pill leads the detail line, so the title keeps the width. -->
    <span v-if="props.meta || props.status" class="flex min-w-0 items-center gap-2 text-sm text-ink-muted">
      <span v-if="props.status" class="contents sm:hidden">
        <ManageStatus :status="props.status" :returned="props.returned" />
      </span>
      <span class="truncate">{{ props.meta }}</span>
    </span>
    <span v-if="props.imported" class="flex min-w-0 items-center gap-1 text-xs text-ink-muted">
      <Icon name="lucide:calendar-sync" class="size-3.5 shrink-0" aria-hidden="true" />
      <span class="truncate">{{ props.imported }}</span>
    </span>
    <span v-if="props.firstLine" class="line-clamp-2 text-sm text-orange-700 dark:text-orange-300">
      <Icon name="lucide:message-square-warning" class="mr-1 inline-block size-4 align-[-3px]" aria-hidden="true" />
      {{ props.firstLine }}
    </span>
  </span>
  <span v-if="props.status" class="hidden shrink-0 sm:inline-flex">
    <ManageStatus :status="props.status" :returned="props.returned" />
  </span>
</template>
