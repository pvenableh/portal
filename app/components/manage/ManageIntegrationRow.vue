<script setup lang="ts">
/**
 * ManageIntegrationRow: one connection in the list (inside an `ios-group` <ul>): provider icon, its name, the provider
 * and the last sync, the status pill, and why it needs attention. At least 44px tall. A button (opening the
 * connection's actions) for people who may manage it; plain text for editors.
 *
 *   <li><ManageIntegrationRow :item="item" :interactive="canManage" @open="open(item)" /></li>
 */
import type { ManageIntegration } from '#shared/types/integrations'

const props = defineProps<{ item: ManageIntegration; interactive?: boolean; now?: Date }>()
const emit = defineEmits<{ open: [] }>()
const title = computed(() => integrationTitle(props.item))
const detail = computed(() =>
  [props.item.label ? props.item.providerName : '', syncLine(props.item, props.now)].filter(Boolean).join(' · '),
)
const note = computed(() => statusNote(props.item))
const row = 'flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left'
</script>

<template>
  <component
    :is="props.interactive ? 'button' : 'div'"
    :type="props.interactive ? 'button' : undefined"
    :aria-haspopup="props.interactive ? 'dialog' : undefined"
    :class="[row, props.interactive && 'ios-press hover:bg-foreground/[0.03]']"
    @click="props.interactive && emit('open')"
  >
    <span
      class="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/[0.06] text-ink-muted"
      aria-hidden="true"
    >
      <Icon :name="`lucide:${PROVIDER_ICON[props.item.provider] ?? 'plug'}`" class="size-5" />
    </span>
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="truncate font-regular">{{ title }}</span>
      <!-- Phones: the pill leads, and the detail wraps rather than losing the sync time. -->
      <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-ink-muted">
        <span class="contents sm:hidden"><ManageIntegrationStatus :status="props.item.status" /></span>
        <span class="min-w-0">{{ detail }}</span>
      </span>
      <span
        v-if="note"
        class="line-clamp-3 text-sm"
        :class="props.item.status === 'paused' ? 'text-ink-muted' : 'text-red-700 dark:text-red-300'"
      >
        <Icon
          v-if="props.item.status !== 'paused'"
          name="lucide:triangle-alert"
          class="mr-1 inline-block size-4 align-[-3px]"
          aria-hidden="true"
        />
        {{ note }}
      </span>
    </span>
    <span class="hidden shrink-0 sm:inline-flex"><ManageIntegrationStatus :status="props.item.status" /></span>
    <Icon
      v-if="props.interactive"
      name="lucide:chevron-right"
      class="size-4 shrink-0 text-ink-muted"
      aria-hidden="true"
    />
  </component>
</template>
