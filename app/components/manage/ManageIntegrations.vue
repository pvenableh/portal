<script setup lang="ts">
/**
 * ManageIntegrations: an organization's connections (calendars its events are imported from). A list of rows; for
 * owners and staff a row opens its actions in a sheet (Sync now, Pause / Resume, Test, Replace the key, Remove with a
 * confirmation that says what happens to its events), and "Connect" opens ManageIntegrationConnect. Editors see the
 * same list with no actions, and why.
 *
 *   <ManageIntegrations :list="data" partner-name="Tioga Chamber" @changed="refresh" />
 *   <ManageIntegrations :list="mock" partner-name="…" :api="mockApi" :now="fixed" />          (styleguide)
 *
 * `api` defaults to the routes under /api/manage/partners/<id>/integrations. `connect` opens the connect sheet on one
 * provider (styleguide).
 */
import { toast } from 'vue-sonner'
import type { IntegrationTestResult, ManageIntegration, ManageIntegrationList } from '#shared/types/integrations'

const props = defineProps<{
  list: ManageIntegrationList
  partnerName: string
  api?: IntegrationApi
  now?: Date
}>()
const emit = defineEmits<{ changed: [] }>()
const haptic = useHaptic()

const api = computed(() => props.api ?? integrationApi(props.list.partner))
const items = ref<ManageIntegration[]>([...props.list.items])
watch(
  () => props.list.items,
  (next) => (items.value = [...next]),
)
const providerOf = (item: ManageIntegration) => props.list.providers.find((p) => p.id === item.provider) ?? null

// ── Connect ──
const connectOpen = ref(false)
const connectProvider = ref<ManageIntegration['provider'] | undefined>(undefined)
function connect(provider?: ManageIntegration['provider']) {
  connectProvider.value = provider
  connectOpen.value = true
}
function added(item: ManageIntegration) {
  items.value = [...items.value, item]
  emit('changed')
}
defineExpose({ connect })

// ── One connection's actions ──
const current = ref<ManageIntegration | null>(null)
const actionsOpen = ref(false)
const confirmRemove = ref(false)
const busy = ref<'sync' | 'pause' | 'resume' | 'check' | 'remove' | null>(null)
const checked = ref<IntegrationTestResult | null>(null)
const failure = ref<string | null>(null)
const keyOpen = ref(false)

function openActions(item: ManageIntegration) {
  current.value = item
  confirmRemove.value = false
  checked.value = null
  failure.value = null
  actionsOpen.value = true
}
function replace(item: ManageIntegration) {
  items.value = items.value.map((i) => (i.id === item.id ? item : i))
  if (current.value?.id === item.id) current.value = item
}

async function act<T>(kind: NonNullable<typeof busy.value>, run: () => Promise<T>, fallback: string) {
  busy.value = kind
  failure.value = null
  try {
    return await run()
  } catch (err) {
    failure.value = manageError(err, fallback).message
    haptic.error()
    return null
  } finally {
    busy.value = null
  }
}

async function syncNow() {
  const item = current.value
  if (!item) return
  const result = await act('sync', () => api.value.sync(item.id), 'The sync didn’t run. Please try again.')
  if (!result) return
  replace({
    ...item,
    status: result.status,
    lastError: result.error,
    ...(result.ok ? { lastSyncAt: (props.now ?? new Date()).toISOString(), lastSyncCount: result.fetched } : {}),
  })
  if (result.ok) {
    haptic.success()
    toast.success(syncResultLine(result))
  } else {
    failure.value = syncResultLine(result)
    haptic.error()
  }
  emit('changed')
}

async function setStatus(status: 'active' | 'paused') {
  const item = current.value
  if (!item) return
  const updated = await act(
    status === 'paused' ? 'pause' : 'resume',
    () => api.value.update(item.id, { status }),
    'That didn’t change. Please try again.',
  )
  if (!updated) return
  replace(updated)
  haptic.success()
  toast.success(status === 'paused' ? 'Paused. Nothing is imported until you resume it.' : 'Resumed. It syncs again.')
  emit('changed')
}

async function check() {
  const item = current.value
  if (!item) return
  const result = await act('check', () => api.value.check(item.id), 'The test didn’t run. Please try again.')
  if (!result) return
  checked.value = result
  if (result.ok) haptic.success()
  else haptic.error()
}

async function remove() {
  const item = current.value
  if (!item) return
  const out = await act('remove', () => api.value.remove(item.id), 'It wasn’t removed. Please try again.')
  if (!out) return
  items.value = items.value.filter((i) => i.id !== item.id)
  actionsOpen.value = false
  haptic.success()
  toast.success(removedLine(out))
  emit('changed')
}

// One sheet at a time: the actions close while the key sheet is open.
function openKey() {
  actionsOpen.value = false
  keyOpen.value = true
}

function keySaved(item: ManageIntegration) {
  replace(item)
  emit('changed')
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p
      v-if="!props.list.canManage"
      class="flex gap-3 rounded-[var(--radius-card)] bg-foreground/[0.04] p-4 text-sm text-ink-muted"
      role="note"
    >
      <Icon name="lucide:lock" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        Only {{ props.partnerName }}’s owner (and SO-TIER staff) can connect, pause or remove a calendar, because a
        connection holds the organization’s keys. You can see how each one is doing here.
      </span>
    </p>
    <p
      v-else-if="!props.list.secretsReady"
      class="rounded-[var(--radius-card)] bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200"
      role="note"
    >
      This site can’t store keys yet, so connections that need one (ChamberMaster) can’t be saved. Calendar feeds work.
    </p>

    <ul v-if="items.length" class="ios-group" aria-label="Connections">
      <li v-for="item in items" :key="item.id">
        <ManageIntegrationRow
          :item="item"
          :now="props.now"
          :interactive="props.list.canManage"
          @open="openActions(item)"
        />
      </li>
    </ul>
    <div v-else class="ios-group">
      <AppEmpty
        icon="plug"
        title="No calendars connected"
        :description="
          props.list.canManage
            ? 'Connect ChamberMaster or any public calendar feed, and its events are imported for review.'
            : 'Nothing is connected yet. The organization’s owner can connect one.'
        "
      >
        <div class="flex flex-col items-center gap-1">
          <AppButton
            v-if="props.list.canManage && props.list.providers.length"
            variant="brand"
            size="default"
            class="min-h-11"
            @click="connect()"
          >
            <Icon name="lucide:plus" class="size-4" />
            Connect a calendar
          </AppButton>
          <ManageEmptyGuide slug="connect-calendar" />
        </div>
      </AppEmpty>
    </div>

    <p class="px-1 text-sm text-ink-muted">
      Imported events sync every six hours and wait for SO-TIER review before they go live. They’re edited where they
      came from; here they’re read-only.
    </p>

    <ManageIntegrationConnect
      v-if="props.list.canManage"
      v-model:open="connectOpen"
      :providers="props.list.providers"
      :secrets-ready="props.list.secretsReady"
      :api="api"
      :provider="connectProvider"
      @created="added"
    />

    <AppSheet
      v-if="current"
      v-model:open="actionsOpen"
      :title="integrationTitle(current)"
      :description="current.label ? current.providerName : undefined"
      :detents="[0.7, 0.92]"
    >
      <div v-if="!confirmRemove" class="flex flex-col gap-4 pb-2">
        <dl class="ios-group">
          <div class="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5">
            <dt class="text-sm text-ink-muted">Status</dt>
            <dd><ManageIntegrationStatus :status="current.status" /></dd>
          </div>
          <div class="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5">
            <dt class="text-sm text-ink-muted">Last sync</dt>
            <dd class="text-right text-sm">{{ syncLine(current, props.now) }}</dd>
          </div>
          <div
            v-for="f in providerOf(current) ? providerFields(providerOf(current)!).settings : []"
            :key="f.key"
            class="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5"
          >
            <dt class="shrink-0 text-sm text-ink-muted">{{ f.label }}</dt>
            <dd class="min-w-0 truncate text-right text-sm">{{ current.config?.[f.key] ?? '—' }}</dd>
          </div>
          <div v-if="keyHint(current)" class="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5">
            <dt class="text-sm text-ink-muted">Key</dt>
            <dd class="text-right text-sm" :class="{ 'font-mono': current.secretLast4 }">{{ keyHint(current) }}</dd>
          </div>
        </dl>

        <p
          v-if="statusNote(current)"
          class="rounded-2xl px-4 py-3 text-sm"
          :class="
            current.status === 'paused' ? 'bg-foreground/[0.04] text-ink-muted' : 'bg-destructive/10 text-destructive'
          "
        >
          {{ statusNote(current) }}
        </p>
        <p
          v-if="checked"
          class="rounded-2xl px-4 py-3 text-sm"
          :class="
            checked.ok
              ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              : 'bg-destructive/10 text-destructive'
          "
          role="status"
        >
          {{ testLine(checked) }}
        </p>
        <p v-if="failure" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {{ failure }}
        </p>

        <div class="grid grid-cols-2 gap-2">
          <AppButton
            variant="brand"
            size="default"
            class="min-h-11"
            :disabled="!!busy || current.status === 'paused'"
            @click="syncNow"
          >
            <Icon
              :name="busy === 'sync' ? 'lucide:loader-circle' : 'lucide:refresh-cw'"
              class="size-4"
              :class="{ 'animate-spin': busy === 'sync' }"
            />
            Sync now
          </AppButton>
          <AppButton size="default" class="min-h-11" :disabled="!!busy" @click="check">
            <Icon
              :name="busy === 'check' ? 'lucide:loader-circle' : 'lucide:plug-zap'"
              class="size-4"
              :class="{ 'animate-spin': busy === 'check' }"
            />
            Test
          </AppButton>
          <AppButton
            v-if="current.status === 'active'"
            size="default"
            class="min-h-11"
            :disabled="!!busy"
            @click="setStatus('paused')"
          >
            <Icon name="lucide:pause" class="size-4" />
            Pause
          </AppButton>
          <AppButton v-else size="default" class="min-h-11" :disabled="!!busy" @click="setStatus('active')">
            <Icon name="lucide:play" class="size-4" />
            Resume
          </AppButton>
          <AppButton
            v-if="providerOf(current)?.needsSecret"
            size="default"
            class="min-h-11"
            :disabled="!!busy"
            aria-haspopup="dialog"
            @click="openKey"
          >
            <Icon name="lucide:key-round" class="size-4" />
            Replace key
          </AppButton>
        </div>
        <AppButton
          variant="ghost"
          size="default"
          class="min-h-11 text-destructive hover:text-destructive"
          :disabled="!!busy"
          @click="confirmRemove = true"
        >
          <Icon name="lucide:trash-2" class="size-4" />
          Remove this connection
        </AppButton>
      </div>

      <div v-else class="flex flex-col gap-4 pb-2" role="group" aria-labelledby="remove-h">
        <h3 id="remove-h" class="font-regular text-lg">Remove {{ integrationTitle(current) }}?</h3>
        <p class="text-sm">{{ REMOVE_EXPLAINED }}</p>
        <p class="text-sm text-ink-muted">To stop imports for a while instead, pause it.</p>
        <p v-if="failure" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {{ failure }}
        </p>
        <div class="flex flex-wrap justify-end gap-2">
          <AppButton
            size="default"
            class="min-h-11 flex-1 sm:flex-none"
            :disabled="!!busy"
            @click="confirmRemove = false"
          >
            Keep it
          </AppButton>
          <AppButton
            size="default"
            class="min-h-11 flex-1 bg-destructive text-white hover:bg-destructive/90 sm:flex-none"
            :disabled="!!busy"
            @click="remove"
          >
            <Icon v-if="busy === 'remove'" name="lucide:loader-circle" class="size-4 animate-spin" />
            Remove
          </AppButton>
        </div>
      </div>
    </AppSheet>

    <ManageIntegrationKey
      v-if="current && providerOf(current)?.needsSecret"
      v-model:open="keyOpen"
      :item="current"
      :provider="providerOf(current)!"
      :secrets-ready="props.list.secretsReady"
      :api="api"
      @saved="keySaved"
    />
  </div>
</template>
