<script setup lang="ts">
// /manage/review/<kind>/<id> (staff): read a submission, then approve, return with a note, or unpublish.
import { toast } from 'vue-sonner'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Textarea } from '~/components/ui/textarea'
import { KIND_LABEL, isManageKind, reviewInput, type ManageKind, type ReviewAction } from '#shared/utils/manage'
import type { ReviewDetail } from '#shared/types/manage'

definePageMeta({ layout: 'manage', validate: (route) => isManageKind(route.params.kind) })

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

const note = ref('')
const noteError = ref<string | null>(null)
const busy = ref<ReviewAction | null>(null)
const fields = computed(() =>
  KIND_FORM[kind.value].filter((f) => item.value?.values[f.name] != null && item.value?.values[f.name] !== ''),
)

function display(name: string, value: unknown) {
  const f = KIND_FORM[kind.value].find((x) => x.name === name)
  if (f?.type === 'select') return f.options?.find((o) => o.value === value)?.label ?? String(value)
  if (f?.type === 'checkbox') return value ? 'Yes' : 'No'
  return String(value)
}

async function act(action: ReviewAction) {
  noteError.value = null
  const body = { action, note: note.value.trim() || null }
  const check = reviewInput.safeParse(body)
  if (!check.success) {
    noteError.value = firstIssue(check.error).message
    haptic.error()
    return
  }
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
    await navigateTo('/manage/review')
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
  <div>
    <template v-if="item">
      <ManageHeading :eyebrow="`Review · ${KIND_LABEL[item.kind].one}`" :title="item.title" back="/manage/review">
        <span class="inline-flex flex-wrap items-center gap-2">
          <ManageStatus :status="item.status" />
          <span v-if="item.partner">For {{ item.partner.name }}</span>
          <span v-if="item.submitter">
            · sent by {{ item.submitter.name }}
            <template v-if="item.submitter.email">({{ item.submitter.email }})</template>
          </span>
        </span>
      </ManageHeading>

      <div class="grid gap-8 xl:grid-cols-[1fr_20rem]">
        <dl class="ios-group divide-y divide-border">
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
          <section v-if="item.status === 'in_review'" class="ios-group flex flex-col gap-4 p-4" aria-label="Decision">
            <Field :data-invalid="!!noteError || undefined">
              <FieldLabel for="review-note">Note to the submitter</FieldLabel>
              <Textarea id="review-note" v-model="note" :rows="4" class="glass-field rounded-2xl text-base" />
              <FieldDescription>Needed to return it. Say what to change.</FieldDescription>
              <FieldError v-if="noteError" :errors="[noteError]" />
            </Field>
            <div class="flex flex-col gap-2">
              <AppButton variant="brand" size="default" :disabled="!!busy" @click="act('approve')">
                <Icon
                  :name="busy === 'approve' ? 'lucide:loader-circle' : 'lucide:check'"
                  class="size-4"
                  :class="{ 'animate-spin': busy === 'approve' }"
                />
                Approve and publish
              </AppButton>
              <AppButton size="default" :disabled="!!busy" @click="act('return')">
                <Icon
                  :name="busy === 'return' ? 'lucide:loader-circle' : 'lucide:undo-2'"
                  class="size-4"
                  :class="{ 'animate-spin': busy === 'return' }"
                />
                Return with note
              </AppButton>
            </div>
          </section>
          <section
            v-else-if="item.status === 'published'"
            class="ios-group flex flex-col gap-3 p-4"
            aria-label="Decision"
          >
            <Field>
              <FieldLabel for="review-note">Note (optional)</FieldLabel>
              <Textarea id="review-note" v-model="note" :rows="3" class="glass-field rounded-2xl text-base" />
            </Field>
            <AppButton size="default" :disabled="!!busy" @click="act('unpublish')">
              <Icon name="lucide:eye-off" class="size-4" />
              Take off the site
            </AppButton>
          </section>
          <p v-else class="ios-group p-4 text-sm text-ink-muted">
            Nothing to decide: this item is {{ item.status === 'draft' ? 'a draft' : 'withdrawn' }}.
          </p>
          <h2 class="eyebrow text-ink-muted">History</h2>
          <div class="ios-group p-4"><ManageHistory :entries="item.history" /></div>
        </aside>
      </div>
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
  </div>
</template>
