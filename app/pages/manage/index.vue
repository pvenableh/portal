<script setup lang="ts">
// /manage: the workspace overview as an inbox: what needs your changes, staff's queue, what's in review, drafts. One
// "New" button opens the kinds you may submit. Above the inbox, the Getting started card (ManageWelcome) until it is
// closed or done. Your organizations follow as compact rows.
import type { ManageListItem } from '#shared/types/manage'
import { guideReader } from '#shared/guides'

useSeoMeta({ title: 'Manage', robots: 'noindex' })

const { me, org, setOrg } = await useManage()
const { data: items, status } = await useFetch<ManageListItem[]>('/api/manage/items', {
  key: 'manage-mine',
  default: () => [],
})
const { data: queue } = await useManageQueue()

const who = computed(() => guideReader(me.value, org.value))
const greeting = computed(() => (me.value?.firstName ? `Hi, ${me.value.firstName}` : 'Manage'))
</script>

<template>
  <ManagePage class="flex flex-col gap-8">
    <ManageTitle :title="greeting" class="mb-0!">
      What needs you, and what you sent. SO-TIER staff review everything before it goes on the site.
      <template #actions>
        <ManageNewButton :org="org" :switchable="(me?.partners.length ?? 0) > 1" />
      </template>
    </ManageTitle>

    <ManageWelcome
      v-if="me"
      :user-id="me.id"
      :who="who"
      :first-name="me.firstName"
      :items="items.length"
      :class="status === 'pending' && 'hidden'"
    />
    <AppSkeleton v-if="status === 'pending'" class="h-40 rounded-[var(--radius-card)]" />
    <ManageInbox v-else :items="items" :queue="me?.staff ? queue : null" />

    <section v-if="me?.partners.length" aria-labelledby="orgs-h" class="flex flex-col gap-2">
      <h2 id="orgs-h" class="eyebrow px-1 text-ink-muted">Your organizations</h2>
      <ul class="ios-group">
        <li v-for="p in me.partners" :key="p.id">
          <NuxtLink
            :to="`/manage/partner/${p.id}`"
            class="ios-press flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-foreground/[0.03]"
            @click="setOrg(p.id)"
          >
            <ManageLogo :logo="p.logo" />
            <span class="min-w-0 flex-1 truncate font-regular">{{ p.name }}</span>
            <span class="text-sm text-ink-muted">{{ p.role === 'owner' ? 'Owner' : 'Editor' }}</span>
            <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
    </section>
  </ManagePage>
</template>
