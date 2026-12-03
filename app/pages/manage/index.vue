<script setup lang="ts">
// /manage: the workspace overview. What you can submit, your organizations, staff's queue, and your submissions.
import { KIND_LABEL, MEMBER_KINDS } from '#shared/utils/manage'
import type { ManageListItem, ReviewQueueItem } from '#shared/types/manage'

useSeoMeta({ title: 'Your workspace', robots: 'noindex' })

const { me, setOrg } = await useManage()
const { data: items, status } = await useFetch<ManageListItem[]>('/api/manage/items', {
  key: 'manage-mine',
  default: () => [],
})
const { data: queue } = await useFetch<ReviewQueueItem[]>('/api/manage/review', {
  key: 'manage-queue-count',
  default: () => [],
  immediate: !!me.value?.staff,
})

const returned = computed(() => items.value.filter((i) => i.returnNote))
const greeting = computed(() => (me.value?.firstName ? `Hi, ${me.value.firstName}` : 'Your workspace'))
const blurbs: Record<string, string> = {
  event: 'Share an event on the regional calendar.',
  business: 'List a business in the regional directory.',
  podcast: 'An episode as an MP3, or a YouTube or Spotify link.',
  promotion: 'Ask for a featured spot on Discover.',
}
</script>

<template>
  <ManagePage class="flex flex-col gap-10">
    <ManageHeading eyebrow="SO-TIER workspace" :title="greeting" class="mb-0!">
      Submit events, listings, podcasts and featured spots. SO-TIER staff review everything before it goes on the site.
    </ManageHeading>

    <section v-if="returned.length" aria-labelledby="returned-h" class="flex flex-col gap-3">
      <h2 id="returned-h" class="eyebrow text-amber-700 dark:text-amber-300">Needs your changes</h2>
      <ManageItemList :items="returned" />
    </section>

    <section aria-labelledby="submit-h" class="flex flex-col gap-3">
      <h2 id="submit-h" class="eyebrow text-ink-muted">Submit something</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <AppCard v-for="kind in MEMBER_KINDS" :key="kind" :to="`/manage/new/${kind}`" interactive>
          <div class="flex items-start gap-4">
            <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-aqua/20 text-accent-ink">
              <Icon :name="`lucide:${KIND_LABEL[kind].icon}`" class="size-5" />
            </span>
            <span class="flex flex-col gap-0.5">
              <span class="font-regular">{{ KIND_LABEL[kind].one }}</span>
              <span class="text-sm text-ink-muted">{{ blurbs[kind] }}</span>
            </span>
          </div>
        </AppCard>
      </div>
    </section>

    <section v-if="me?.partners.length" aria-labelledby="orgs-h" class="flex flex-col gap-3">
      <h2 id="orgs-h" class="eyebrow text-ink-muted">Your organizations</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <AppCard v-for="p in me.partners" :key="p.id" :to="`/manage/partner/${p.id}`" interactive @click="setOrg(p.id)">
          <div class="flex items-center gap-4">
            <span
              class="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white ring-1 ring-border"
            >
              <NuxtImg
                v-if="p.logo"
                :src="p.logo"
                width="96"
                height="96"
                fit="contain"
                alt=""
                class="size-full object-contain p-1"
              />
              <Icon v-else name="lucide:building-2" class="size-5 text-brand-navy" />
            </span>
            <span class="flex min-w-0 flex-col">
              <span class="truncate font-regular">{{ p.name }}</span>
              <span class="text-sm text-ink-muted">Profile, services, events, stories, podcasts</span>
            </span>
          </div>
        </AppCard>
      </div>
    </section>

    <section v-if="me?.staff" aria-labelledby="staff-h" class="flex flex-col gap-3">
      <h2 id="staff-h" class="eyebrow text-ink-muted">{{ me.admin ? 'Admin' : 'Staff' }}</h2>
      <div class="grid gap-3 sm:grid-cols-2">
        <AppCard to="/manage/review" interactive>
          <div class="flex items-center gap-4">
            <span
              class="grid size-11 place-items-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300"
            >
              <Icon name="lucide:clipboard-check" class="size-5" />
            </span>
            <span class="flex flex-col">
              <span class="font-regular">Review queue</span>
              <span class="text-sm text-ink-muted">
                {{ queue.length === 1 ? '1 item waiting' : `${queue.length} items waiting` }}
              </span>
            </span>
          </div>
        </AppCard>
        <AppCard v-if="me.admin" to="/manage/activity" interactive>
          <div class="flex items-center gap-4">
            <span class="grid size-11 place-items-center rounded-2xl bg-brand-aqua/20 text-accent-ink">
              <Icon name="lucide:activity" class="size-5" />
            </span>
            <span class="flex flex-col">
              <span class="font-regular">Activity</span>
              <span class="text-sm text-ink-muted">Everything that happened in the workspace</span>
            </span>
          </div>
        </AppCard>
        <AppCard to="/manage/people" interactive>
          <div class="flex items-center gap-4">
            <span class="grid size-11 place-items-center rounded-2xl bg-foreground/[0.06]">
              <Icon name="lucide:users" class="size-5" />
            </span>
            <span class="flex flex-col">
              <span class="font-regular">People</span>
              <span class="text-sm text-ink-muted">Link people to partners, invite new ones</span>
            </span>
          </div>
        </AppCard>
      </div>
    </section>

    <section aria-labelledby="mine-h" class="flex flex-col gap-3">
      <h2 id="mine-h" class="eyebrow text-ink-muted">My submissions</h2>
      <AppSkeleton v-if="status === 'pending'" class="h-40 rounded-[var(--radius-card)]" />
      <ManageItemList
        v-else
        :items="items"
        empty-title="Nothing submitted yet"
        empty-text="What you submit shows up here, with its review status."
      />
    </section>
  </ManagePage>
</template>
