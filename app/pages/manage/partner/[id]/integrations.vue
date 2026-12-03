<script setup lang="ts">
// /manage/partner/<id>/integrations: the calendars an organization's events are imported from (docs/accounts.md,
// "Connections"). Owners and staff connect, sync, pause, replace keys and remove; editors see the status only.
import type { ManageIntegrationList } from '#shared/types/integrations'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const { me, setOrg } = await useManage()
const { data, error, refresh, status } = await useFetch<ManageIntegrationList>(
  () => `/api/manage/partners/${route.params.id}/integrations`,
  { key: `manage-integrations-${route.params.id}` },
)
const partnerName = computed(() => me.value?.partners.find((p) => p.id === id.value)?.name ?? 'This organization')
useSeoMeta({ title: () => `Integrations · ${partnerName.value}`, robots: 'noindex' })
if (data.value) setOrg(id.value)

const manager = ref<{ connect: () => void } | null>(null)
</script>

<template>
  <ManagePage>
    <template v-if="data">
      <ManageTitle title="Integrations" :back="`/manage/partner/${id}`">
        Calendars {{ partnerName }}’s events are imported from.
        <template #actions>
          <ManageOrgSwitcher :current="id" class="lg:hidden" />
          <AppButton
            v-if="data.canManage && data.providers.length && data.items.length"
            variant="brand"
            size="default"
            class="min-h-11"
            @click="manager?.connect()"
          >
            <Icon name="lucide:plus" class="size-4" />
            Connect
          </AppButton>
        </template>
      </ManageTitle>
      <ManageIntegrations ref="manager" :list="data" :partner-name="partnerName" @changed="refresh()" />
    </template>
    <AppSkeleton v-else-if="status === 'pending'" class="h-40 rounded-[var(--radius-card)]" />
    <div v-else class="ios-group">
      <AppEmpty
        icon="plug"
        title="Not one of your organizations"
        :description="error?.statusCode === 404 ? 'Ask SO-TIER staff to link your account to it.' : 'Please try again.'"
      >
        <AppButton to="/manage">Back to Manage</AppButton>
      </AppEmpty>
    </div>
  </ManagePage>
</template>
