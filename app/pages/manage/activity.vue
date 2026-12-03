<script setup lang="ts">
// /manage/activity (portal admins): everything that happened in the workspace, newest first. Submissions, reviews,
// withdrawals, live profile edits and people linked or unlinked, from the review trail and the partner links. Filter by
// what happened, by kind, or by person (tap a name). Read-only.
import { toast } from 'vue-sonner'
import { KIND_LABEL, type ManageKind } from '#shared/utils/manage'
import type { ActivityAction, ActivityEntry, ActivityResponse } from '#shared/types/manage'

useSeoMeta({ title: 'Activity', robots: 'noindex' })
const NuxtLink = resolveComponent('NuxtLink')

const { me } = await useManage()
const action = ref('')
const kind = ref('')
const person = ref<{ id: string; name: string } | null>(null)
const query = computed(() => ({
  action: action.value || undefined,
  kind: kind.value || undefined,
  person: person.value?.id,
}))

const { data, status, error } = await useFetch<ActivityResponse>('/api/manage/activity', {
  key: 'manage-activity',
  query,
  immediate: !!me.value?.admin,
})

// Older pages are appended below the first one; a new filter starts over.
const older = ref<ActivityEntry[]>([])
const next = ref<string | null>(null)
const loadingMore = ref(false)
watch(
  data,
  (d) => {
    older.value = []
    next.value = d?.next ?? null
  },
  { immediate: true },
)
const entries = computed(() => [...(data.value?.entries ?? []), ...older.value])

async function loadMore() {
  if (!next.value) return
  loadingMore.value = true
  try {
    const page = await $fetch<ActivityResponse>('/api/manage/activity', {
      query: { ...query.value, before: next.value },
    })
    older.value.push(...page.entries)
    next.value = page.next
  } catch (err) {
    toast.error(manageError(err).message)
  } finally {
    loadingMore.value = false
  }
}

const ACTION: Record<ActivityAction, { verb: string; label: string; icon: string; tone: string; solid: string }> = {
  submitted: {
    verb: 'sent for review',
    label: 'Sent for review',
    icon: 'send',
    tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    solid: 'bg-amber-500 text-white',
  },
  approved: {
    verb: 'approved',
    label: 'Approved',
    icon: 'circle-check',
    tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    solid: 'bg-emerald-600 text-white',
  },
  returned: {
    verb: 'returned',
    label: 'Returned',
    icon: 'undo-2',
    tone: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
    solid: 'bg-orange-500 text-white',
  },
  unpublished: {
    verb: 'took down',
    label: 'Taken down',
    icon: 'eye-off',
    tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    solid: 'bg-rose-600 text-white',
  },
  archived: {
    verb: 'withdrew',
    label: 'Withdrawn',
    icon: 'archive',
    tone: 'bg-foreground/[0.07] text-ink-muted',
    solid: 'bg-slate-500 text-white',
  },
  profile_edited: {
    verb: 'edited the profile of',
    label: 'Profile edits',
    icon: 'pencil-line',
    tone: 'bg-brand-aqua/20 text-accent-ink',
    solid: 'bg-brand-aqua text-brand-navy',
  },
  linked: {
    verb: 'linked',
    label: 'People linked',
    icon: 'user-plus',
    tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    solid: 'bg-sky-600 text-white',
  },
  unlinked: {
    verb: 'unlinked',
    label: 'People unlinked',
    icon: 'user-minus',
    tone: 'bg-foreground/[0.07] text-ink-muted',
    solid: 'bg-slate-500 text-white',
  },
}

// An organization is published, unpublished or archived by an admin, not reviewed.
const PARTNER_VERB: Partial<Record<ActivityAction, string>> = {
  approved: 'published',
  unpublished: 'unpublished',
  archived: 'archived',
}
const verbOf = (e: ActivityEntry) =>
  (e.target.kind === 'partner' ? PARTNER_VERB[e.action] : undefined) ?? ACTION[e.action].verb

const actionOptions = (Object.keys(ACTION) as ActivityAction[]).map((a) => ({ value: a, label: ACTION[a].label }))
const kindOptions = [
  ...(Object.keys(KIND_LABEL) as ManageKind[]).map((k) => ({ value: k, label: KIND_LABEL[k].many })),
  { value: 'partner', label: 'Organizations' },
]

const tiles = computed(() => {
  const n = data.value?.last30 ?? {}
  return [
    { label: 'Waiting now', value: data.value?.waiting ?? 0, icon: 'inbox', to: '/manage/review' },
    { label: 'Sent for review', value: n.submitted ?? 0, icon: ACTION.submitted.icon, action: 'submitted' },
    { label: 'Approved', value: n.approved ?? 0, icon: ACTION.approved.icon, action: 'approved' },
    { label: 'Returned', value: n.returned ?? 0, icon: ACTION.returned.icon, action: 'returned' },
    {
      label: 'Profile edits',
      value: n.profile_edited ?? 0,
      icon: ACTION.profile_edited.icon,
      action: 'profile_edited',
    },
    { label: 'People linked', value: n.linked ?? 0, icon: ACTION.linked.icon, action: 'linked' },
  ]
})

/** Entries grouped by day, newest day first. */
const days = computed(() => {
  const groups: { key: string; label: string; items: ActivityEntry[] }[] = []
  for (const e of entries.value) {
    const d = e.at ? new Date(e.at) : null
    const key = d ? d.toDateString() : 'unknown'
    let g = groups.at(-1)
    if (!g || g.key !== key) {
      g = { key, label: dayLabel(d), items: [] }
      groups.push(g)
    }
    g.items.push(e)
  }
  return groups
})
function dayLabel(d: Date | null) {
  if (!d) return 'Undated'
  const today = new Date()
  const yesterday = new Date(Date.now() - 864e5)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}
const clock = (at: string | null) =>
  at ? new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''
const kindLabel = (e: ActivityEntry) =>
  e.target.kind === 'partner' ? 'Organization' : e.target.kind ? KIND_LABEL[e.target.kind].one : 'Item'

const filtered = computed(() => !!(action.value || kind.value || person.value))
function clearFilters() {
  action.value = ''
  kind.value = ''
  person.value = null
}
</script>

<template>
  <ManagePage>
    <ManageHeading eyebrow="Admin" title="Activity">
      Everything that happens in Manage: what people send, what staff approve or return, profile edits and who was
      linked to which organization.
    </ManageHeading>

    <div v-if="!me?.admin" class="ios-group">
      <AppEmpty icon="lock" title="For SO-TIER admins" description="Activity is for portal admins." />
    </div>

    <template v-else>
      <section aria-label="The last 30 days" class="mb-8">
        <p class="eyebrow mb-3 text-ink-muted">Last 30 days</p>
        <ul class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <li v-for="t in tiles" :key="t.label">
            <component
              :is="t.to ? NuxtLink : 'button'"
              v-haptic
              :to="t.to"
              :type="t.to ? undefined : 'button'"
              class="card-surface ios-press flex h-full w-full flex-col items-start gap-3 p-4 text-left transition-shadow hover:shadow-md"
              :class="{ 'ring-2 ring-brand-aqua': t.action && action === t.action }"
              :aria-pressed="t.to ? undefined : action === t.action"
              @click="t.action && (action = action === t.action ? '' : t.action)"
            >
              <Icon :name="`lucide:${t.icon}`" class="size-5 text-ink-muted" aria-hidden="true" />
              <span class="flex flex-col">
                <span class="text-3xl leading-none font-light tabular-nums">{{ t.value }}</span>
                <span class="mt-1 text-sm text-ink-muted">{{ t.label }}</span>
              </span>
            </component>
          </li>
        </ul>
      </section>

      <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <FiltersSelect v-model="action" label="What happened" all-label="Everything" :options="actionOptions" />
        <FiltersSelect v-model="kind" label="Kind" all-label="All kinds" :options="kindOptions" icon="shapes" />
        <button
          v-if="person"
          type="button"
          class="ios-press inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-aqua/20 px-4 text-sm text-accent-ink"
          @click="person = null"
        >
          <Icon name="lucide:user-round" class="size-4" />
          {{ person.name }}
          <Icon name="lucide:x" class="size-4" aria-label="Show everyone" />
        </button>
        <AppButton v-if="filtered" variant="ghost" size="sm" class="sm:ml-auto" @click="clearFilters">
          Clear filters
        </AppButton>
      </div>

      <AppSkeleton v-if="status === 'pending' && !data" class="h-72 rounded-[var(--radius-card)]" />
      <p v-else-if="error" class="text-destructive" role="alert">{{ manageError(error).message }}</p>
      <div v-else-if="entries.length" class="flex flex-col gap-8" :class="{ 'opacity-60': status === 'pending' }">
        <section v-for="day in days" :key="day.key" :aria-label="day.label" class="flex flex-col gap-3">
          <h2 class="eyebrow text-ink-muted">{{ day.label }}</h2>
          <ul class="ios-group">
            <li v-for="e in day.items" :key="e.id" class="flex items-start gap-3 px-4 py-3.5">
              <span class="relative shrink-0" aria-hidden="true">
                <ManageAvatar v-if="e.by" :name="e.by.name" :avatar="e.by.avatar" />
                <span v-else class="grid size-10 place-items-center rounded-full bg-foreground/[0.06] text-ink-muted">
                  <Icon name="lucide:user-round" class="size-5" />
                </span>
                <span
                  class="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-[var(--group-bg)]"
                  :class="ACTION[e.action].solid"
                >
                  <Icon :name="`lucide:${ACTION[e.action].icon}`" class="size-3" />
                </span>
              </span>
              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <p class="leading-snug">
                  <button
                    v-if="e.by"
                    type="button"
                    class="font-regular underline-offset-4 hover:underline"
                    :title="e.by.email ?? undefined"
                    @click="person = { id: e.by.id, name: e.by.name }"
                  >
                    {{ e.by.name }}
                  </button>
                  <span v-else class="text-ink-muted">Someone</span>
                  {{ ' ' }}{{ verbOf(e) }}
                  <template v-if="e.subject">
                    <button
                      type="button"
                      class="font-regular underline-offset-4 hover:underline"
                      @click="person = { id: e.subject.id, name: e.subject.name }"
                    >
                      {{ e.subject.name }}
                    </button>
                    {{ e.action === 'unlinked' ? 'from' : 'to' }}
                  </template>
                  <ManageLogo
                    v-if="e.target.kind === 'partner'"
                    :logo="e.target.logo"
                    size="xs"
                    class="mr-1 inline-grid align-[-4px]"
                  />
                  <NuxtLink
                    v-if="e.target.href"
                    :to="e.target.href"
                    class="font-regular text-accent-ink underline-offset-4 hover:underline"
                  >
                    {{ e.target.title }}
                  </NuxtLink>
                  <span v-else class="font-regular">{{ e.target.title }}</span>
                </p>
                <p class="text-sm text-ink-muted">{{ kindLabel(e) }} · {{ clock(e.at) }}</p>
                <p v-if="e.note" class="mt-1 border-l-2 border-border pl-3 text-sm whitespace-pre-line text-ink-muted">
                  {{ e.note }}
                </p>
              </div>
            </li>
          </ul>
        </section>
        <div v-if="next" class="flex justify-center">
          <AppButton variant="outline" :disabled="loadingMore" @click="loadMore">
            <Icon v-if="loadingMore" name="lucide:loader-circle" class="size-4 animate-spin" />
            Show older activity
          </AppButton>
        </div>
      </div>
      <div v-else class="ios-group">
        <AppEmpty
          icon="activity"
          :title="filtered ? 'Nothing matches' : 'No activity yet'"
          :description="filtered ? 'Try another filter, or clear them.' : 'What people do in Manage shows up here.'"
        />
      </div>
    </template>
  </ManagePage>
</template>
