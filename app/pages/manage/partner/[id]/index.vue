<script setup lang="ts">
// /manage/partner/<id>: one organization's workspace for its people. Profile and services (live on save), and its
// events, stories, podcasts, opportunities and featured spots (reviewed before they go live).
import { KIND_LABEL, PARTNER_KINDS } from '#shared/utils/manage'
import type { ManageListItem, ManagePartnerProfile } from '#shared/types/manage'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const { me, setOrg } = await useManage()
const { user } = useUserSession()
const meName = computed(() => [user.value?.first_name, user.value?.last_name].filter(Boolean).join(' '))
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

const tab = ref<'content' | 'profile' | 'people'>('content')
const kindFilter = ref('')
const statusFilter = ref('')
const kindOptions = computed(() => kindChips(items.value))
const statusOptions = computed(() =>
  statusChips(items.value.filter((i) => !kindFilter.value || i.kind === kindFilter.value)),
)
const shown = computed(() =>
  items.value.filter(
    (i) =>
      (!kindFilter.value || i.kind === kindFilter.value) &&
      (!statusFilter.value || statusGroup(i.status) === statusFilter.value),
  ),
)
const formKey = ref(0)

async function profileSaved() {
  await refresh()
  formKey.value++
}
</script>

<template>
  <ManagePage>
    <template v-if="profile">
      <ManageTitle :title="profile.values.partner">
        Edit how {{ profile.values.partner }} appears on SO-TIER, and manage what it shares.
        <template #actions>
          <ManageOrgSwitcher :current="profile.id" class="lg:hidden" />
          <ManagePartnerStatus
            :id="profile.id"
            :name="profile.values.partner"
            :status="profile.status"
            @changed="refresh()"
          />
          <AppButton :to="`/manage/partner/${profile.id}/integrations`" size="sm">
            <Icon name="lucide:plug" class="size-4" />
            Integrations
          </AppButton>
          <AppButton v-if="profile.slug && profile.status === 'published'" :to="`/partners/${profile.slug}`" size="sm">
            View page
          </AppButton>
        </template>
      </ManageTitle>

      <AppSegmented
        v-model="tab"
        class="mb-6 w-full sm:w-auto"
        label="Organization section"
        :options="[
          { value: 'content', label: 'Content', icon: 'files' },
          { value: 'profile', label: 'Profile & services', icon: 'building-2' },
          { value: 'people', label: 'People', icon: 'users' },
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
        <div v-if="kindOptions.length > 1 || statusOptions.length > 1" class="flex flex-col gap-2">
          <FiltersChips
            v-if="kindOptions.length > 1"
            v-model="kindFilter"
            :options="kindOptions"
            label="Kind"
            all-label="Everything"
            class="[&_button]:min-h-11"
          />
          <FiltersChips
            v-if="statusOptions.length > 1"
            v-model="statusFilter"
            :options="statusOptions"
            label="Status"
            all-label="Any status"
            class="[&_button]:min-h-11"
          />
        </div>
        <AppSkeleton v-if="status === 'pending'" class="h-40 rounded-[var(--radius-card)]" />
        <ManageItemList
          v-else
          :items="shown"
          guide="organization-content"
          :empty-title="items.length ? 'Nothing matches' : 'Nothing here yet'"
          :empty-text="
            items.length
              ? 'Try another kind or status.'
              : 'Add an event, story, podcast or opportunity for your organization.'
          "
        />
      </div>

      <section v-else-if="tab === 'people'" aria-labelledby="members-h" class="flex flex-col gap-3">
        <h2 id="members-h" class="eyebrow text-ink-muted">Who looks after {{ profile.values.partner }}</h2>
        <ul v-if="profile.members.length" class="ios-group">
          <li v-for="m in profile.members" :key="m.id" class="flex items-center gap-3 px-4 py-3">
            <ManageAvatar :name="m.name" :avatar="m.avatar" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate font-regular">
                {{ m.name }}
                <template v-if="m.name === meName">(you)</template>
              </span>
              <span v-if="m.email" class="truncate text-sm text-ink-muted">{{ m.email }}</span>
            </span>
            <span
              v-if="m.pending"
              class="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold tracking-wide text-amber-700 dark:text-amber-300"
            >
              Invited
            </span>
            <span class="text-sm text-ink-muted">{{ m.role === 'owner' ? 'Owner' : 'Editor' }}</span>
          </li>
        </ul>
        <div v-else class="ios-group">
          <AppEmpty icon="users" title="Nobody linked yet" />
        </div>
        <p class="text-sm text-ink-muted">
          <template v-if="me?.staff">
            Add or remove people on
            <NuxtLink to="/manage/people" class="text-accent-ink underline">People</NuxtLink>
            .
          </template>
          <template v-else>To add or remove someone, ask SO-TIER staff.</template>
        </p>
      </section>

      <div v-else class="grid gap-8 xl:grid-cols-[1fr_18rem]">
        <ManagePartnerForm :key="formKey" :profile="profile" @saved="profileSaved" />
        <aside class="flex flex-col gap-3 xl:self-start" aria-labelledby="changes-h">
          <h2 id="changes-h" class="eyebrow text-ink-muted">Recent changes</h2>
          <div class="card-surface p-4">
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
        <AppButton to="/manage">Back to Manage</AppButton>
      </AppEmpty>
    </div>
  </ManagePage>
</template>
