<script setup lang="ts">
// /manage/review (moderators and admins): everything waiting for review across the portal's collections, oldest first,
// filtered by kind and organization and, for imported events, by calendar (kept in the
// address: ?kind=&org=&source=), with a select mode to approve several at once.
// "Live" lists recent published submissions, to take one off the site.
import type { ManageKind } from '#shared/utils/manage'
import type { ReviewBatchResult, ReviewQueueItem } from '#shared/types/manage'

useSeoMeta({ title: 'Review', robots: 'noindex' })

const { me } = await useManage()
const view = useQueryParam('view', 'queue')
const kind = useQueryParam('kind')
const org = useQueryParam('org')
const source = useQueryParam('source')
const {
  data: items,
  status,
  error,
} = await useFetch<ReviewQueueItem[]>('/api/manage/review', {
  key: 'manage-review',
  query: { view: computed(() => (view.value === 'live' ? 'live' : 'queue')) },
  default: () => [],
  immediate: !!me.value?.staff,
})

const approveMany = (list: { kind: ManageKind; id: string | number }[]) =>
  $fetch<ReviewBatchResult>('/api/manage/review/batch', { method: 'POST', body: { action: 'approve', items: list } })

async function decided() {
  await refreshNuxtData(['manage-review', 'manage-queue-count'])
}
</script>

<template>
  <ManagePage>
    <ManageTitle title="Review">
      Approve to publish, or return with a note saying what to change. Approving uses your own account.
    </ManageTitle>
    <div v-if="!me?.staff" class="ios-group">
      <AppEmpty icon="lock" title="For SO-TIER staff" description="Review is for portal moderators and admins." />
    </div>
    <template v-else>
      <AppSegmented
        v-model="view"
        class="mb-5"
        label="Which items"
        :options="[
          { value: 'queue', label: 'Waiting', icon: 'inbox' },
          { value: 'live', label: 'Live', icon: 'globe' },
        ]"
      />
      <AppSkeleton v-if="status === 'pending'" class="h-48 rounded-[var(--radius-card)]" />
      <p v-else-if="error" class="text-destructive" role="alert">{{ manageError(error).message }}</p>
      <ManageQueue
        v-else-if="items.length"
        :key="view"
        v-model:kind="kind"
        v-model:org="org"
        v-model:source="source"
        :items="items"
        :approve="view === 'live' ? null : approveMany"
        @decided="decided"
      />
      <div v-else class="ios-group">
        <AppEmpty
          :icon="view === 'queue' ? 'check-check' : 'globe'"
          :title="view === 'queue' ? 'Nothing waiting' : 'No live submissions'"
          :description="
            view === 'queue' ? 'New submissions appear here when someone sends them for review.' : undefined
          "
        >
          <ManageEmptyGuide slug="review-queue" />
        </AppEmpty>
      </div>
    </template>
  </ManagePage>
</template>
