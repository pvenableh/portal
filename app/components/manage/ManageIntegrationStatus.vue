<script setup lang="ts">
/**
 * ManageIntegrationStatus: a connection's status as a small pill (Connected, Paused, Needs attention).
 *   <ManageIntegrationStatus status="error" />
 */
import type { IntegrationStatus } from '#shared/types/integrations'
import { INTEGRATION_STATUS_LABEL } from '#shared/utils/integrations'

const props = defineProps<{ status: IntegrationStatus }>()
const tone: Record<IntegrationStatus, string> = {
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  paused: 'bg-foreground/[0.07] text-ink-muted',
  error: 'bg-red-500/15 text-red-700 dark:text-red-300',
}
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide whitespace-nowrap"
    :class="tone[props.status]"
  >
    {{ INTEGRATION_STATUS_LABEL[props.status] }}
  </span>
</template>
