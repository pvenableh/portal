<script setup lang="ts">
/** The inside of a ManageListRow (icon, text, status). Not used on its own. */
import { KIND_LABEL, type ManageKind } from '#shared/utils/manage'

const props = defineProps<{
  kind: ManageKind
  title: string
  meta?: string
  status?: string
  returned?: boolean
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
    <span v-if="props.meta" class="truncate text-sm text-ink-muted">{{ props.meta }}</span>
    <span v-if="props.firstLine" class="truncate text-sm text-orange-700 dark:text-orange-300">
      <Icon name="lucide:message-square-warning" class="mr-1 inline size-4 align-[-3px]" aria-hidden="true" />
      {{ props.firstLine }}
    </span>
  </span>
  <ManageStatus v-if="props.status" :status="props.status" :returned="props.returned" />
</template>
