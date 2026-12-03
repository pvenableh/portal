<script setup lang="ts">
// /manage/review/<kind>/<id> (staff): read a submission, then approve, return with a note, or unpublish, from the
// sticky action bar. After a decision the next item in the queue opens (same filter as the queue page), or the queue.
import { toast } from 'vue-sonner'
import { KIND_LABEL, isManageKind, reviewInput, type ManageKind, type ReviewAction } from '#shared/utils/manage'
import type { ReviewDetail } from '#shared/types/manage'

definePageMeta({ validate: (route) => isManageKind(route.params.kind) })

const route = useRoute()
const kind = computed(() => route.params.kind as ManageKind)
const assetUrl = useAssetUrl()
const haptic = useHaptic()
const {
  data: item,
  error,
  refresh,
} = await useFetch<ReviewDetail>(() => `/api/manage/review/${route.params.kind}/${route.params.id}`, {
  key: `manage-review-${route.params.kind}-${route.params.id}`,
})
useSeoMeta({ title: () => `Review: ${item.value?.title ?? ''}`, robots: 'noindex' })

const busy = ref<ReviewAction | null>(null)
const fields = computed(() =>
  KIND_FORM[kind.value].filter((f) => item.value?.values[f.name] != null && item.value?.values[f.name] !== ''),
)

// The queue, filtered as the queue page was (?kind=&org=), for "Approve and next".
const { data: queue } = await useManageQueue()
const filter = computed(() => ({
  kind: String(route.query.kind ?? ''),
  org: String(route.query.org ?? ''),
  source: String(route.query.source ?? ''),
}))
const filtered = computed(() => filterQueue(queue.value, filter.value))
const current = computed(() => ({ kind: kind.value, id: item.value?.id ?? String(route.params.id) }))
const hasNext = computed(() => filtered.value.some((q) => reviewKey(q) !== reviewKey(current.value)))
const back = computed(() => {
  const q = new URLSearchParams(queueQuery(filter.value))
  if (item.value?.status === 'published') q.set('view', 'live')
  return `/manage/review${q.size ? `?${q}` : ''}`
})

function display(name: string, value: unknown) {
  const f = KIND_FORM[kind.value].find((x) => x.name === name)
  if (f?.type === 'select') return f.options?.find((o) => o.value === value)?.label ?? String(value)
  if (f?.type === 'checkbox') return value ? 'Yes' : 'No'
  return String(value)
}

async function act(action: ReviewAction, note: string | null = null) {
  const body = { action, note }
  const check = reviewInput.safeParse(body)
  if (!check.success) {
    toast.error(firstIssue(check.error).message)
    haptic.error()
    return
  }
  const before = filtered.value
  const decided = current.value
  const wasLive = item.value?.status === 'published'
  busy.value = action
  try {
    await $fetch(`/api/manage/review/${kind.value}/${route.params.id}`, { method: 'POST', body })
    haptic.success()
    toast.success(
      action === 'approve'
        ? 'Approved. It’s live now.'
        : action === 'return'
          ? 'Returned with your note.'
          : 'Taken off the site.',
    )
    await refreshNuxtData(['manage-review', 'manage-queue-count'])
    const next = wasLive ? null : nextInQueue(before, filtered.value, decided)
    const query = queueQuery(filter.value)
    await navigateTo(
      next
        ? { path: `/manage/review/${next.kind}/${next.id}`, query }
        : { path: '/manage/review', query: wasLive ? { ...query, view: 'live' } : query },
    )
  } catch (err) {
    toast.error(manageError(err, 'That didn’t work. Please try again.').message)
    haptic.error()
    await refresh()
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <ManagePage>
    <template v-if="item">
      <ManageTitle :title="item.title" :back="back">
        <span class="inline-flex flex-wrap items-center gap-2">
          <ManageStatus :status="item.status" />
          <span>{{ KIND_LABEL[item.kind].one }}</span>
          <span v-if="item.partner">· for {{ item.partner.name }}</span>
          <span v-if="item.submitter">
            · sent by {{ item.submitter.name }}
            <template v-if="item.submitter.email">({{ item.submitter.email }})</template>
          </span>
        </span>
      </ManageTitle>

      <div class="grid gap-8 xl:grid-cols-[1fr_20rem]">
        <dl class="ios-group">
          <div v-for="f in fields" :key="f.name" class="grid gap-1 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
            <dt class="text-sm text-ink-muted">{{ f.label }}</dt>
            <dd class="min-w-0">
              <img
                v-if="f.type === 'image'"
                :src="assetUrl(String(item.values[f.name]), 'medium')"
                alt=""
                class="max-h-64 rounded-xl object-contain"
              />
              <audio
                v-else-if="f.type === 'audio'"
                :src="assetUrl(String(item.values[f.name]))"
                controls
                preload="none"
                class="w-full"
              />
              <a
                v-else-if="f.type === 'url'"
                :href="String(item.values[f.name])"
                target="_blank"
                rel="noopener nofollow"
                class="break-all underline underline-offset-4"
              >
                {{ item.values[f.name] }}
              </a>
              <p v-else class="break-words whitespace-pre-line">{{ display(f.name, item.values[f.name]) }}</p>
            </dd>
          </div>
        </dl>

        <aside class="flex flex-col gap-4 xl:sticky xl:top-10 xl:self-start">
          <p
            v-if="item.status !== 'in_review' && item.status !== 'published'"
            class="card-surface p-4 text-sm text-ink-muted"
          >
            Nothing to decide: this item is {{ item.status === 'draft' ? 'a draft' : 'withdrawn' }}.
          </p>
          <h2 class="eyebrow text-ink-muted">History</h2>
          <div class="card-surface p-4"><ManageHistory :entries="item.history" /></div>
        </aside>
      </div>
      <ManageReviewBar
        class="mt-6"
        :status="item.status"
        :busy="busy"
        :has-next="hasNext"
        @approve="act('approve')"
        @return="(note) => act('return', note)"
        @unpublish="(note) => act('unpublish', note)"
      />
    </template>
    <div v-else class="ios-group">
      <AppEmpty
        icon="file-question"
        title="We couldn’t open that"
        :description="error?.statusCode === 403 ? 'Review is for SO-TIER staff.' : 'It may have been removed.'"
      >
        <AppButton to="/manage/review">Back to the queue</AppButton>
      </AppEmpty>
    </div>
  </ManagePage>
</template>
