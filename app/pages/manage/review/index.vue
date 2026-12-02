<script setup lang="ts">
// /manage/review (moderators and admins): everything waiting for review across the portal's collections, oldest first;
// "Live" lists recent published submissions, to take one off the site.
import { KIND_LABEL } from '#shared/utils/manage'
import type { ReviewQueueItem } from '#shared/types/manage'

definePageMeta({ layout: 'manage' })
useSeoMeta({ title: 'Review', robots: 'noindex' })

const { me } = await useManage()
const view = ref<'queue' | 'live'>('queue')
const {
  data: items,
  status,
  error,
} = await useFetch<ReviewQueueItem[]>('/api/manage/review', {
  key: 'manage-review',
  query: { view },
  default: () => [],
  immediate: !!me.value?.staff,
})
const when = (at: string | null) =>
  at ? new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''
</script>

<template>
  <div>
    <ManageHeading eyebrow="Staff" title="Review">
      Approve to publish, or return with a note saying what to change. Approving uses your own account.
    </ManageHeading>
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
      <ul v-else-if="items.length" class="ios-group divide-y divide-border overflow-hidden">
        <li v-for="item in items" :key="`${item.kind}:${item.id}`">
          <NuxtLink
            :to="`/manage/review/${item.kind}/${item.id}`"
            class="ios-press flex items-center gap-3 px-4 py-3.5 hover:bg-foreground/[0.03]"
          >
            <span
              class="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/[0.06] text-ink-muted"
              aria-hidden="true"
            >
              <Icon :name="`lucide:${KIND_LABEL[item.kind].icon}`" class="size-5" />
            </span>
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="truncate font-regular">{{ item.title }}</span>
              <span class="truncate text-sm text-ink-muted">
                {{ KIND_LABEL[item.kind].one }}
                <template v-if="item.partner">· {{ item.partner.name }}</template>
                <template v-if="item.submitter">· {{ item.submitter.name }}</template>
              </span>
            </span>
            <span class="hidden text-sm text-ink-muted sm:inline">{{ when(item.updatedAt) }}</span>
            <ManageStatus :status="item.status" />
            <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
      <div v-else class="ios-group">
        <AppEmpty
          :icon="view === 'queue' ? 'check-check' : 'globe'"
          :title="view === 'queue' ? 'Nothing waiting' : 'No live submissions'"
          :description="
            view === 'queue' ? 'New submissions appear here when someone sends them for review.' : undefined
          "
        />
      </div>
    </template>
  </div>
</template>
