<script setup lang="ts">
// /manage/people (staff): who looks after which partner. Link an account by email (it becomes a contributor), invite
// an email that has no account yet (a join link), or unlink someone (the link is set to removed, never deleted).
import { toast } from 'vue-sonner'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { linkInput } from '#shared/utils/manage'
import type { PeopleLink, PeopleLinkResult, PeopleResponse } from '#shared/types/manage'

useSeoMeta({ title: 'People', robots: 'noindex' })

const { me } = await useManage()
const haptic = useHaptic()
const { data, refresh, error } = await useFetch<PeopleResponse>('/api/manage/people', {
  key: 'manage-people',
  default: () => ({ links: [], partners: [], accounts: [] }),
  immediate: !!me.value?.staff,
})

const form = reactive({ email: '', partner: '' as number | '', role: 'editor' as 'owner' | 'editor' })
const errors = reactive<Record<string, string | null>>({})
const busy = ref(false)
const invite = ref<PeopleLinkResult | null>(null)
const filter = ref('')
const view = ref<'linked' | 'everyone' | 'organizations'>('linked')
const unlinkedOnly = ref(false)
const accountsShown = computed(() => {
  const q = filter.value.trim().toLowerCase()
  return data.value.accounts.filter(
    (a) =>
      (!unlinkedOnly.value || !a.partners.length) &&
      (!q || [a.user.name, a.user.email, ...a.partners.map((p) => p.name)].some((s) => s?.toLowerCase().includes(q))),
  )
})
const unlinkedCount = computed(() => data.value.accounts.filter((a) => !a.partners.length).length)
const ROLE_LABEL: Record<string, string> = {
  member: 'Member',
  contributor: 'Contributor',
  moderator: 'Moderator',
  admin: 'Admin',
}
const since = (at: string | null) =>
  at ? new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
/** Every organization with the people linked to it (active and invited), filterable by status and the search box. */
const orgStatus = ref<'all' | 'published' | 'draft' | 'archived'>('all')
const orgs = computed(() =>
  data.value.partners.map((o) => ({
    ...o,
    people: data.value.links
      .filter((l) => l.partner.id === o.id)
      .map((l) => ({ id: l.user.id, name: l.user.name, avatar: l.user.avatar })),
  })),
)
const orgFilters = computed(() => {
  const n = (s: string) => orgs.value.filter((o) => (o.status ?? 'draft') === s).length
  return [
    { value: 'all' as const, label: 'All', count: orgs.value.length },
    { value: 'published' as const, label: 'Live', count: n('published') },
    { value: 'draft' as const, label: 'Draft', count: n('draft') },
    { value: 'archived' as const, label: 'Archived', count: n('archived') },
  ]
})
const orgsShown = computed(() => {
  const q = filter.value.trim().toLowerCase()
  return orgs.value.filter(
    (o) =>
      (orgStatus.value === 'all' || (o.status ?? 'draft') === orgStatus.value) &&
      (!q || [o.name, ...o.people.map((p) => p.name)].some((s) => s.toLowerCase().includes(q))),
  )
})
/** Pick this organization in the form and take the visitor to it. */
function startLinkTo(id: number) {
  form.partner = id
  window.scrollTo({ top: 0, behavior: 'smooth' })
  nextTick(() => document.getElementById('pp-email')?.focus({ preventScroll: true }))
}
/** Fill the form with this person's email and take the visitor to it. */
function startLink(email: string | null) {
  if (!email) return
  form.email = email
  window.scrollTo({ top: 0, behavior: 'smooth' })
  nextTick(() => document.getElementById('pp-partner')?.focus({ preventScroll: true }))
}
/** Linked people, one row per person with every organization they look after (a person may act for several). */
const people = computed(() => {
  const byUser = new Map<
    string,
    { user: PeopleLink['user']; portalRole: PeopleLink['portalRole']; links: PeopleLink[] }
  >()
  for (const l of data.value.links) {
    const p = byUser.get(l.user.id) ?? { user: l.user, portalRole: l.portalRole, links: [] }
    p.links.push(l)
    byUser.set(l.user.id, p)
  }
  return [...byUser.values()].map((p) => ({
    ...p,
    links: p.links.sort((a, b) => a.partner.name.localeCompare(b.partner.name)),
  }))
})
const shown = computed(() => {
  const q = filter.value.trim().toLowerCase()
  if (!q) return people.value
  return people.value.filter((p) =>
    [p.user.name, p.user.email, ...p.links.map((l) => l.partner.name)].some((s) => s?.toLowerCase().includes(q)),
  )
})

async function link() {
  for (const k of Object.keys(errors)) errors[k] = null
  invite.value = null
  const body = { email: form.email, partner: form.partner === '' ? NaN : Number(form.partner), role: form.role }
  const check = linkInput.safeParse(body)
  if (!check.success) {
    const { field, message } = firstIssue(check.error)
    errors[field ?? 'email'] = field === 'partner' ? 'Choose a partner.' : message
    haptic.error()
    return
  }
  busy.value = true
  try {
    const res = await $fetch<PeopleLinkResult>('/api/manage/people/link', { method: 'POST', body: check.data })
    haptic.success()
    if (res.outcome === 'linked') {
      toast.success('Linked. They can manage the partner next time they open Manage.')
      form.email = ''
    } else {
      invite.value = res
    }
    await refresh()
  } catch (err) {
    const { message, field } = manageError(err, 'That didn’t work. Please try again.')
    errors[field ?? 'email'] = message
    haptic.error()
  } finally {
    busy.value = false
  }
}

async function unlink(id: string, who: string, partner: string) {
  if (!window.confirm(`Unlink ${who} from ${partner}? They keep their account; they just stop managing ${partner}.`))
    return
  try {
    await $fetch('/api/manage/people/unlink', { method: 'POST', body: { id } })
    toast.success('Unlinked.')
    await refresh()
  } catch (err) {
    toast.error(manageError(err).message)
  }
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Link copied.')
  } catch {
    toast.error('Copy didn’t work. Select the link and copy it.')
  }
}
</script>

<template>
  <ManagePage>
    <ManageHeading eyebrow="Staff" title="People">
      Link a person to the partner they work for. They can then edit its profile and services and manage its content.
    </ManageHeading>
    <div v-if="!me?.staff" class="ios-group">
      <AppEmpty icon="lock" title="For SO-TIER staff" description="People is for portal moderators and admins." />
    </div>
    <div v-else class="flex flex-col gap-8">
      <form
        class="card-surface grid gap-5 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start sm:p-6"
        novalidate
        @submit.prevent="link"
      >
        <Field :data-invalid="!!errors.email || undefined">
          <FieldLabel for="pp-email">Email</FieldLabel>
          <Input
            id="pp-email"
            v-model="form.email"
            type="email"
            autocomplete="off"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          />
          <FieldDescription>No account yet? We’ll send them a link to join.</FieldDescription>
          <FieldError v-if="errors.email" :errors="[errors.email]" />
        </Field>
        <Field :data-invalid="!!errors.partner || undefined">
          <FieldLabel for="pp-partner">Partner</FieldLabel>
          <select
            id="pp-partner"
            v-model="form.partner"
            class="glass-field h-11 w-full rounded-[var(--radius-control)] px-3 text-base"
          >
            <option value="">Choose…</option>
            <option v-for="p in data.partners" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
          <FieldError v-if="errors.partner" :errors="[errors.partner]" />
        </Field>
        <Field>
          <FieldLabel for="pp-role">Role</FieldLabel>
          <select
            id="pp-role"
            v-model="form.role"
            class="glass-field h-11 w-full rounded-[var(--radius-control)] px-3 text-base sm:w-32"
          >
            <option value="editor">Editor</option>
            <option value="owner">Owner</option>
          </select>
        </Field>
        <div class="sm:col-span-3">
          <AppButton type="submit" variant="brand" size="default" :disabled="busy">
            <Icon
              :name="busy ? 'lucide:loader-circle' : 'lucide:link'"
              class="size-4"
              :class="{ 'animate-spin': busy }"
            />
            Link or invite
          </AppButton>
        </div>
      </form>

      <div v-if="invite" class="card-surface flex flex-col gap-3 p-4 sm:p-6" role="status">
        <p class="font-regular">
          {{ invite.emailed ? 'Invitation sent.' : 'There’s no account with that email yet.' }}
        </p>
        <p class="text-sm text-ink-muted">
          {{
            invite.emailed ? 'They can also use this link' : 'Email isn’t set up here, so send them this link yourself'
          }}. It works for 14 days, for that email address only: they create an account or sign in, then accept.
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <code class="min-w-0 flex-1 truncate rounded-xl bg-surface-sunken px-3 py-2 text-xs">
            {{ invite.joinUrl }}
          </code>
          <AppButton size="sm" @click="copy(invite.joinUrl!)">Copy link</AppButton>
        </div>
      </div>

      <section aria-labelledby="links-h" class="flex flex-col gap-3">
        <h2 id="links-h" class="sr-only">People</h2>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <AppSegmented
            v-model="view"
            label="Which people"
            :options="[
              { value: 'linked', label: `Linked (${people.length})`, icon: 'link' },
              { value: 'everyone', label: `Everyone (${data.accounts.length})`, icon: 'users' },
              { value: 'organizations', label: `Organizations (${data.partners.length})`, icon: 'building-2' },
            ]"
          />
          <Input
            v-model="filter"
            type="search"
            placeholder="Filter by name, email or partner"
            aria-label="Filter people"
            class="glass-field h-10 max-w-xs rounded-full text-base"
          />
        </div>
        <p v-if="error" class="text-destructive" role="alert">{{ manageError(error).message }}</p>

        <template v-if="view === 'linked'">
          <ul v-if="shown.length" class="ios-group">
            <li v-for="p in shown" :key="p.user.id" class="flex flex-wrap items-start gap-3 px-4 py-3">
              <ManageAvatar :name="p.user.name" :avatar="p.user.avatar" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate font-regular">{{ p.user.name }}</span>
                <span class="truncate text-sm text-ink-muted">{{ p.user.email }}</span>
                <span class="text-sm text-ink-muted">
                  {{ ROLE_LABEL[p.portalRole ?? ''] ?? 'No portal role' }}
                  <template v-if="p.links.length > 1">· {{ p.links.length }} organizations</template>
                </span>
              </span>
              <ul class="flex w-full flex-col gap-1 sm:w-80">
                <li v-for="l in p.links" :key="l.id" class="flex min-w-0 items-center gap-2 text-sm">
                  <ManageLogo :logo="l.partner.logo" size="sm" />
                  <span class="flex min-w-0 flex-1 flex-col">
                    <span class="truncate">{{ l.partner.name }}</span>
                    <span class="text-xs text-ink-muted">
                      {{ l.role === 'owner' ? 'Owner' : 'Editor' }}
                      <template v-if="l.status === 'pending'">· invited</template>
                    </span>
                  </span>
                  <AppButton
                    size="sm"
                    variant="ghost"
                    :aria-label="`Unlink ${p.user.name} from ${l.partner.name}`"
                    @click="unlink(l.id, p.user.name, l.partner.name)"
                  >
                    Unlink
                  </AppButton>
                </li>
              </ul>
            </li>
          </ul>
          <div v-else class="ios-group">
            <AppEmpty icon="users" title="Nobody linked yet" description="Linked people appear here." />
          </div>
        </template>

        <template v-else-if="view === 'everyone'">
          <label class="flex w-fit items-center gap-2 text-sm text-ink-muted">
            <input v-model="unlinkedOnly" type="checkbox" class="size-4 accent-brand-navy" />
            Only people not linked to a partner ({{ unlinkedCount }})
          </label>
          <ul v-if="accountsShown.length" class="ios-group">
            <li v-for="a in accountsShown" :key="a.user.id" class="flex flex-wrap items-center gap-3 px-4 py-3">
              <ManageAvatar :name="a.user.name" :avatar="a.user.avatar" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate font-regular">
                  {{ a.user.name }}
                  <span v-if="a.status === 'suspended'" class="text-sm text-destructive">· suspended</span>
                </span>
                <span class="truncate text-sm text-ink-muted">{{ a.user.email }}</span>
              </span>
              <span class="flex min-w-0 flex-col text-sm sm:w-64">
                <span v-for="p in a.partners" :key="p.id" class="flex min-w-0 items-center gap-2">
                  <ManageLogo :logo="p.logo" size="xs" />
                  <span class="truncate">
                    {{ p.name }}
                    <template v-if="p.pending">(invited)</template>
                  </span>
                </span>
                <span v-if="!a.partners.length" class="text-ink-muted italic">Not linked</span>
                <span class="text-ink-muted">
                  {{ ROLE_LABEL[a.portalRole ?? ''] ?? 'No role' }}
                  <template v-if="a.since">· joined {{ since(a.since) }}</template>
                </span>
              </span>
              <AppButton v-if="a.user.email" size="sm" variant="ghost" @click="startLink(a.user.email)">Link</AppButton>
            </li>
          </ul>
          <div v-else class="ios-group">
            <AppEmpty icon="users" title="Nobody matches" />
          </div>
        </template>

        <template v-else>
          <div class="flex flex-wrap gap-2" role="group" aria-label="Show organizations">
            <button
              v-for="f in orgFilters"
              :key="f.value"
              type="button"
              class="ios-press inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm"
              :class="orgStatus === f.value ? 'bg-brand-navy text-white' : 'bg-foreground/[0.06] text-ink-muted'"
              :aria-pressed="orgStatus === f.value"
              @click="orgStatus = f.value"
            >
              {{ f.label }}
              <span class="tabular-nums opacity-70">{{ f.count }}</span>
            </button>
          </div>
          <ul v-if="orgsShown.length" class="ios-group">
            <li v-for="o in orgsShown" :key="o.id" class="flex flex-wrap items-center gap-3 px-4 py-3">
              <ManageLogo :logo="o.logo" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate font-regular">{{ o.name }}</span>
                <span class="flex items-center gap-2 text-sm text-ink-muted">
                  <ManageStatus :status="o.status ?? 'draft'" />
                  <template v-if="o.people.length">
                    {{ o.people.length === 1 ? '1 person' : `${o.people.length} people` }}
                  </template>
                  <template v-else>Nobody linked</template>
                </span>
              </span>
              <span v-if="o.people.length" class="flex -space-x-2" :aria-label="o.people.map((p) => p.name).join(', ')">
                <ManageAvatar
                  v-for="p in o.people.slice(0, 5)"
                  :key="p.id"
                  :name="p.name"
                  :avatar="p.avatar"
                  size="sm"
                  class="ring-2 ring-[var(--group-bg)]"
                  :title="p.name"
                />
                <span
                  v-if="o.people.length > 5"
                  class="grid size-8 place-items-center rounded-full bg-foreground/[0.08] text-[11px] font-bold ring-2 ring-[var(--group-bg)]"
                >
                  +{{ o.people.length - 5 }}
                </span>
              </span>
              <span class="flex gap-1">
                <AppButton
                  v-if="o.slug && o.status === 'published'"
                  :to="`/partners/${o.slug}`"
                  size="sm"
                  variant="ghost"
                >
                  View page
                </AppButton>
                <AppButton size="sm" variant="ghost" @click="startLinkTo(o.id)">Link someone</AppButton>
                <ManagePartnerStatus :id="o.id" :name="o.name" :status="o.status" @changed="refresh()" />
              </span>
            </li>
          </ul>
          <div v-else class="ios-group">
            <AppEmpty icon="building-2" title="No organizations match" />
          </div>
        </template>
      </section>
    </div>
  </ManagePage>
</template>
