<script setup lang="ts">
// /manage/partner/<id>: one organization's workspace for its people. Profile and services (live on save), and its
// events, stories, podcasts, opportunities and featured spots (reviewed before they go live).
import { KIND_LABEL, PARTNER_KINDS, type ManageKind } from '#shared/utils/manage'
import type { ManageListItem, ManagePartnerProfile } from '#shared/types/manage'

definePageMeta({ layout: 'manage' })

const route = useRoute()
const id = computed(() => Number(route.params.id))
const { me, setOrg } = await useManage()
const {
  data: profile,
  error,
  refresh,
} = await useFetch<ManagePartnerProfile>(() => `/api/manage/partners/${route.params.id}`, {
  key: `manage-partner-${route.params.id}`,
})
const { data: items, status } = await useFetch<ManageListItem[]>('/api/manage/items', {
  key: `manage-partner-items-${route.params.id}`,
  query: { partner: id },
  default: () => [],
})
useSeoMeta({ title: () => profile.value?.values.partner ?? 'Organization', robots: 'noindex' })
if (profile.value) setOrg(id.value)

const tab = ref<'content' | 'profile'>('content')
const kindFilter = ref<'all' | ManageKind>('all')
const shown = computed(() =>
  kindFilter.value === 'all' ? items.value : items.value.filter((i) => i.kind === kindFilter.value),
)
const formKey = ref(0)

function switchOrg(e: Event) {
  const next = Number((e.target as HTMLSelectElement).value)
  setOrg(next)
  navigateTo(`/manage/partner/${next}`)
}
async function profileSaved() {
  await refresh()
  formKey.value++
}
</script>

<template>
  <div>
    <template v-if="profile">
      <ManageHeading eyebrow="Your organization" :title="profile.values.partner">
        Edit how {{ profile.values.partner }} appears on SO-TIER, and manage what it shares.
        <template #actions>
          <label v-if="(me?.partners.length ?? 0) > 1" class="flex items-center gap-2 text-sm">
            <span class="sr-only">Switch organization</span>
            <select :value="id" class="glass-field h-10 rounded-full px-3 text-base" @change="switchOrg">
              <option v-for="p in me?.partners" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <AppButton v-if="profile.slug && profile.status === 'published'" :to="`/partners/${profile.slug}`" size="sm">
            View page
          </AppButton>
        </template>
      </ManageHeading>

      <AppSegmented
        v-model="tab"
        class="mb-6 w-full sm:w-auto"
        label="Workspace section"
        :options="[
          { value: 'content', label: 'Content', icon: 'files' },
          { value: 'profile', label: 'Profile & services', icon: 'building-2' },
        ]"
      />

      <div v-if="tab === 'content'" class="flex flex-col gap-4">
        <div class="flex flex-wrap gap-2">
          <AppButton
            v-for="kind in PARTNER_KINDS"
            :key="kind"
            :to="`/manage/new/${kind}?partner=${profile.id}`"
            size="sm"
          >
            <Icon name="lucide:plus" class="size-4" />
            {{ KIND_LABEL[kind].one }}
          </AppButton>
        </div>
        <label class="flex w-fit items-center gap-2 text-sm text-ink-muted">
          Show
          <select v-model="kindFilter" class="glass-field h-10 rounded-full px-3 text-base text-foreground">
            <option value="all">Everything</option>
            <option v-for="kind in PARTNER_KINDS" :key="kind" :value="kind">{{ KIND_LABEL[kind].many }}</option>
          </select>
        </label>
        <AppSkeleton v-if="status === 'pending'" class="h-40 rounded-[var(--radius-card)]" />
        <ManageItemList
          v-else
          :items="shown"
          empty-title="Nothing here yet"
          empty-text="Add an event, story, podcast or opportunity for your organization."
        />
      </div>

      <div v-else class="grid gap-8 xl:grid-cols-[1fr_18rem]">
        <ManagePartnerForm :key="formKey" :profile="profile" @saved="profileSaved" />
        <aside class="flex flex-col gap-3 xl:self-start" aria-labelledby="changes-h">
          <h2 id="changes-h" class="eyebrow text-ink-muted">Recent changes</h2>
          <div class="ios-group p-4">
            <ManageHistory :entries="profile.history" :labels="{ submitted: 'Edited' }" />
          </div>
        </aside>
      </div>
    </template>
    <div v-else class="ios-group">
      <AppEmpty
        icon="building-2"
        title="Not one of your organizations"
        :description="error?.statusCode === 404 ? 'Ask SO-TIER staff to link your account to it.' : 'Please try again.'"
      >
        <AppButton to="/manage">Back to your workspace</AppButton>
      </AppEmpty>
    </div>
  </div>
</template>
