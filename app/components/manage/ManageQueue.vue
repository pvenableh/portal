<script setup lang="ts">
/**
 * ManageQueue: staff's review queue as a list, with kind and organization chips above it and, when `approve` is given,
 * a select mode for batch approval: pick rows (or all within the current filter, at most 50), then one "Approve N" in
 * the sticky action bar, with a confirmation. Partial failures stay on screen, item by item, still selected.
 *
 *   <ManageQueue v-model:kind="kind" v-model:org="org" v-model:source="source" :items="queue" :approve="approveMany" />
 *
 * Imported events add a third row of chips, one per connection ("Calendar"): pick one, Select, "Select all", approve
 * that feed's batch.
 *
 * Without `approve` (the Live view) there's no select mode. `preview` keeps the bar in place (styleguide).
 */
import { toast } from 'vue-sonner'
import { KIND_LABEL, REVIEW_BATCH_MAX, reviewKey, type ManageKind } from '#shared/utils/manage'
import type { ReviewBatchResult, ReviewQueueItem } from '#shared/types/manage'

const props = withDefaults(
  defineProps<{
    items: ReviewQueueItem[]
    approve?: ((items: { kind: ManageKind; id: string | number }[]) => Promise<ReviewBatchResult>) | null
    preview?: boolean
  }>(),
  { approve: null, preview: false },
)
const emit = defineEmits<{ decided: [result: ReviewBatchResult] }>()
const kind = defineModel<string>('kind', { default: '' })
const org = defineModel<string>('org', { default: '' })
const source = defineModel<string>('source', { default: '' })
const haptic = useHaptic()

const kinds = computed(() => kindChips(props.items))
const orgs = computed(() => orgChips(filterQueue(props.items, { kind: kind.value })))
const sources = computed(() => sourceChips(filterQueue(props.items, { kind: kind.value, org: org.value })))
const filter = computed(() => ({ kind: kind.value, org: org.value, source: source.value }))
const shown = computed(() => filterQueue(props.items, filter.value))
const query = computed(() => new URLSearchParams(queueQuery(filter.value)).toString())
const linkTo = (item: ReviewQueueItem) =>
  `/manage/review/${item.kind}/${item.id}${query.value ? `?${query.value}` : ''}`

// ── Select mode ──
const selecting = ref(false)
const selected = ref<string[]>([])
const byKey = computed(() => new Map(props.items.map((i) => [reviewKey(i), i])))
const picked = computed(() => selected.value.map((k) => byKey.value.get(k)).filter((i): i is ReviewQueueItem => !!i))
const atCap = computed(() => selected.value.length >= REVIEW_BATCH_MAX)
const allShown = computed(
  () =>
    shown.value.length > 0 &&
    shown.value.slice(0, REVIEW_BATCH_MAX).every((i) => selected.value.includes(reviewKey(i))),
)

// Only what the filter shows can be selected: changing the filter drops the rest.
watch(shown, (list) => {
  const keep = new Set(list.map(reviewKey))
  selected.value = selected.value.filter((k) => keep.has(k))
})

function toggle(item: ReviewQueueItem) {
  const key = reviewKey(item)
  if (selected.value.includes(key)) selected.value = selected.value.filter((k) => k !== key)
  else if (!atCap.value) selected.value = [...selected.value, key]
  haptic.selection()
}
function toggleAll() {
  selected.value = allShown.value ? [] : shown.value.slice(0, REVIEW_BATCH_MAX).map(reviewKey)
  haptic.selection()
}
function setSelecting(on: boolean) {
  selecting.value = on
  selected.value = []
}

// ── Confirm and approve ──
const confirmOpen = ref(false)
const busy = ref(false)
const result = ref<ReviewBatchResult | null>(null)
const failure = ref<string | null>(null)
const groups = computed(() => {
  const out = new Map<string, { label: string; count: number }>()
  for (const i of picked.value) {
    const key = `${queueOrg(i)}:${i.kind}`
    const g = out.get(key) ?? {
      label: `${i.partner?.name ?? 'No organization'} · ${KIND_LABEL[i.kind].many}`,
      count: 0,
    }
    g.count++
    out.set(key, g)
  }
  return [...out.values()]
})
const failed = computed(() =>
  (result.value?.results ?? [])
    .filter((r) => !r.ok)
    .map((r) => ({ ...r, title: byKey.value.get(reviewKey(r))?.title ?? `${KIND_LABEL[r.kind].one} ${r.id}` })),
)
const plural = (n: number) => (n === 1 ? '1 item' : `${n} items`)

function openConfirm() {
  result.value = null
  failure.value = null
  confirmOpen.value = true
}

async function run() {
  if (!props.approve || !picked.value.length) return
  busy.value = true
  failure.value = null
  try {
    const out = await props.approve(picked.value.map((i) => ({ kind: i.kind, id: i.id })))
    result.value = out
    const done = new Set(out.results.filter((r) => r.ok).map(reviewKey))
    selected.value = selected.value.filter((k) => !done.has(k))
    emit('decided', out)
    if (!out.failed) {
      haptic.success()
      toast.success(`Approved ${plural(out.approved)}. They’re live now.`)
      confirmOpen.value = false
      setSelecting(false)
    } else {
      haptic.error()
    }
  } catch (err) {
    failure.value = manageError(err, 'Nothing was approved. Please try again.').message
    haptic.error()
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div v-if="kinds.length > 1 || orgs.length > 1 || sources.length" class="flex flex-col gap-2">
      <FiltersChips
        v-if="kinds.length > 1"
        v-model="kind"
        :options="kinds"
        label="Kind"
        all-label="All kinds"
        class="[&_button]:min-h-11"
      />
      <FiltersChips
        v-if="orgs.length > 1"
        v-model="org"
        :options="orgs"
        label="Organization"
        all-label="All organizations"
        class="[&_button]:min-h-11"
      />
      <FiltersChips
        v-if="sources.length"
        v-model="source"
        :options="sources"
        label="Calendar"
        all-label="Any source"
        class="[&_button]:min-h-11"
      />
    </div>

    <div v-if="props.approve && shown.length" class="flex items-center justify-between gap-3 pl-1">
      <p class="text-sm text-ink-muted">
        {{ selecting ? 'Choose what to approve' : `${plural(shown.length)} waiting, oldest first` }}
      </p>
      <AppButton size="default" variant="ghost" class="min-h-11" @click="setSelecting(!selecting)">
        {{ selecting ? 'Cancel' : 'Select' }}
      </AppButton>
    </div>

    <ul v-if="shown.length" class="ios-group" :aria-label="selecting ? 'Choose items to approve' : undefined">
      <li v-for="item in shown" :key="reviewKey(item)">
        <ManageListRow
          :kind="item.kind"
          :title="item.title"
          :meta="queueMeta(item)"
          :imported="item.source ? importedMark(item) : null"
          :status="selecting ? undefined : item.status"
          :to="linkTo(item)"
          :selectable="selecting"
          :selected="selected.includes(reviewKey(item))"
          :disabled="atCap"
          @toggle="toggle(item)"
        />
      </li>
    </ul>
    <div v-else class="ios-group">
      <AppEmpty icon="filter-x" title="Nothing matches" description="Try another kind or organization.">
        <AppButton size="default" class="min-h-11" @click="((kind = ''), (org = ''))">Show everything</AppButton>
      </AppEmpty>
    </div>

    <ManageActionBar v-if="selecting" :sticky="!props.preview">
      <template #lead>
        <span class="font-bold">{{ selected.length }} selected</span>
        <span v-if="atCap" class="ml-1 text-ink-muted">(the most at once)</span>
      </template>
      <AppButton size="default" @click="toggleAll">
        {{ allShown ? 'Clear' : `Select all ${Math.min(shown.length, REVIEW_BATCH_MAX)}` }}
      </AppButton>
      <AppButton variant="brand" size="default" :disabled="!selected.length" @click="openConfirm">
        <Icon name="lucide:check-check" class="size-4" />
        Approve {{ selected.length || '' }}
      </AppButton>
    </ManageActionBar>

    <AppSheet
      v-model:open="confirmOpen"
      :title="result ? `Approved ${plural(result.approved)}` : `Approve ${plural(picked.length)}?`"
      :description="
        result
          ? `${plural(result.failed)} couldn’t be approved. ${result.failed === 1 ? 'It’s' : 'They’re'} still selected.`
          : 'They go live on so-tier.com now, approved with your own account. Each one is logged in its history.'
      "
      :detents="[0.6, 0.92]"
    >
      <ul v-if="result" class="ios-group" aria-label="Not approved">
        <li v-for="f in failed" :key="reviewKey(f)" class="flex min-h-11 flex-col gap-0.5 px-4 py-3">
          <span class="truncate font-regular">{{ f.title }}</span>
          <span class="text-sm text-destructive">{{ f.message }}</span>
        </li>
      </ul>
      <ul v-else class="ios-group">
        <li v-for="g in groups" :key="g.label" class="flex min-h-11 items-center justify-between gap-3 px-4 py-3">
          <span class="min-w-0 truncate">{{ g.label }}</span>
          <span class="font-bold">{{ g.count }}</span>
        </li>
      </ul>
      <p v-if="failure" class="mt-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {{ failure }}
      </p>
      <template #footer>
        <div class="flex flex-wrap justify-end gap-2">
          <template v-if="result">
            <AppButton size="default" class="min-h-11 flex-1 sm:flex-none" @click="confirmOpen = false">Done</AppButton>
          </template>
          <template v-else>
            <AppButton
              size="default"
              class="min-h-11 flex-1 sm:flex-none"
              :disabled="busy"
              @click="confirmOpen = false"
            >
              Cancel
            </AppButton>
            <AppButton
              variant="brand"
              size="default"
              class="min-h-11 flex-1 sm:flex-none"
              :disabled="busy || !picked.length"
              @click="run"
            >
              <Icon
                :name="busy ? 'lucide:loader-circle' : 'lucide:check-check'"
                :class="['size-4', busy && 'animate-spin']"
              />
              Approve {{ picked.length }}
            </AppButton>
          </template>
        </div>
      </template>
    </AppSheet>
  </div>
</template>
