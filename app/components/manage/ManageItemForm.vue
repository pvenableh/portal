<script setup lang="ts">
/**
 * ManageItemForm: create or edit one submission (event, business listing, podcast episode, featured spot, story,
 * opportunity). Fields come from KIND_FORM (app/utils/manageForms.ts); the shared validators run before sending, and
 * the server runs them again.
 *
 *   <ManageItemForm kind="event" :partner="12" @saved="…" />                 new
 *   <ManageItemForm kind="event" :item-id="44" :initial="item.values" status="draft" />   edit
 *
 * Actions: Save draft · Send for review · Withdraw (edits only). Editing a live item warns that it goes back to review.
 */
import {
  KIND_INPUT,
  KIND_LABEL,
  KIND_NEEDS_PARTNER,
  PARTNER_KINDS,
  retiredStatus,
  type ItemStatus,
  type ManageKind,
} from '#shared/utils/manage'
import type { ManagePartnerLink, ManageSaved } from '#shared/types/manage'

const props = withDefaults(
  defineProps<{
    kind: ManageKind
    itemId?: string | number | null
    initial?: Record<string, unknown> | null
    status?: ItemStatus | null
    /** New items: the organization it's for (null = just me). */
    partner?: number | null
    /** New items: organizations the person may pick from (contributors). */
    partners?: ManagePartnerLink[]
  }>(),
  { itemId: null, initial: null, status: null, partner: null, partners: () => [] },
)
// `imported`: the server answered 409 { reason: 'imported' } (a sync linked the event since it was opened). The page
// shows the read-only view and its note instead of an error.
const emit = defineEmits<{ saved: [result: ManageSaved]; imported: [] }>()

const haptic = useHaptic()
const { data: industries } = useIndustries()
const fields = computed(() => KIND_FORM[props.kind])
const values = reactive<Record<string, unknown>>({ ...blankValues(props.kind), ...(props.initial ?? {}) })
const partnerChoice = ref<number | null>(props.partner)
const errors = reactive<Record<string, string | null>>({})
const formError = ref<string | null>(null)
const saving = ref<string | null>(null)

const isNew = computed(() => props.itemId === null)
const canPickPartner = computed(() => isNew.value && PARTNER_KINDS.includes(props.kind) && props.partners.length > 0)
const needsPartner = computed(() => KIND_NEEDS_PARTNER.includes(props.kind))
const live = computed(() => props.status === 'published')
const retired = computed(() => props.status === 'archived' || props.status === 'deleted')
const label = computed(() => KIND_LABEL[props.kind].one.toLowerCase())
const partnerOptions = computed(() => [
  ...(needsPartner.value ? [] : [{ value: null, label: 'Just me' }]),
  ...props.partners.map((p) => ({ value: p.id as number | null, label: p.name })),
])
const industryOptions = computed(() => (industries.value ?? []).map((i) => ({ value: String(i.id), label: i.name })))

if (needsPartner.value && partnerChoice.value === null && props.partners.length === 1)
  partnerChoice.value = props.partners[0]!.id

function inputType(type: string) {
  return (
    (
      { url: 'url', email: 'email', tel: 'tel', date: 'date', time: 'time', number: 'number' } as Record<string, string>
    )[type] ?? 'text'
  )
}
function str(v: unknown) {
  return v == null ? '' : String(v)
}
function idFor(name: string) {
  return `manage-${props.kind}-${name}`
}

async function save(status: 'draft' | 'in_review' | 'archived' | 'deleted') {
  for (const k of Object.keys(errors)) errors[k] = null
  formError.value = null
  const body: Record<string, unknown> = { ...formPayload(props.kind, values), status }
  if (isNew.value) body.partner = partnerChoice.value
  // The server's rules, here first: the first problem goes next to its field.
  const check = KIND_INPUT[props.kind].safeParse(body)
  if (!check.success) {
    const { field, message } = firstIssue(check.error)
    if (field && field in values) errors[field] = message
    else formError.value = message
    haptic.error()
    await nextTick()
    document.getElementById(idFor(field ?? ''))?.focus()
    return
  }
  if (needsPartner.value && isNew.value && partnerChoice.value === null) {
    formError.value = 'Choose the organization this belongs to.'
    return
  }
  saving.value = status
  try {
    const res = isNew.value
      ? await $fetch<ManageSaved>(`/api/manage/items/${props.kind}`, { method: 'POST', body })
      : await $fetch<ManageSaved>(`/api/manage/items/${props.kind}/${props.itemId}`, { method: 'PATCH', body })
    haptic.success()
    emit('saved', res)
  } catch (err) {
    const { message, field, reason } = manageError(err, 'That didn’t save. Please try again.')
    if (reason === 'imported') emit('imported')
    else if (field && field in values) errors[field] = message
    else formError.value = message
    haptic.error()
  } finally {
    saving.value = null
  }
}
</script>

<template>
  <!-- One column, at most max-w-2xl. Focused fields keep clear of the sticky bar (and the phone toolbar). -->
  <form
    class="flex w-full max-w-2xl flex-col gap-6 [&_:is(input,select,textarea)]:scroll-mb-[calc(var(--toolbar-h)+var(--safe-bottom)+6rem)] md:[&_:is(input,select,textarea)]:scroll-mb-24"
    novalidate
    @submit.prevent="save(retired ? 'draft' : 'in_review')"
  >
    <div
      v-if="live"
      class="rounded-[var(--radius-card)] border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
      role="note"
    >
      This {{ label }} is live. Saving a change takes it off the site until SO-TIER staff approve it again.
    </div>

    <section v-if="canPickPartner || (needsPartner && isNew)" class="card-surface p-4 sm:p-5">
      <AppField
        :id="idFor('partner')"
        label="Submitting for"
        :hint="needsPartner ? undefined : 'Choose your organization to let its other people edit this too.'"
      >
        <AppSelect v-model="partnerChoice" :options="partnerOptions" />
      </AppField>
    </section>

    <section class="card-surface grid gap-5 p-4 sm:p-6">
      <AppField
        v-for="f in fields"
        :id="idFor(f.name)"
        :key="f.name"
        v-slot="field"
        :label="f.type === 'checkbox' ? undefined : f.label"
        :required="f.required"
        :hint="f.type === 'checkbox' ? undefined : f.hint"
        :error="errors[f.name]"
        :control="f.type !== 'image' && f.type !== 'audio'"
      >
        <AppCheckbox
          v-if="f.type === 'checkbox'"
          :model-value="!!values[f.name]"
          @update:model-value="values[f.name] = $event"
        >
          {{ f.label }}
        </AppCheckbox>
        <AppTextarea
          v-else-if="f.type === 'rich' || f.type === 'textarea'"
          :model-value="str(values[f.name])"
          :rows="f.name === 'transcript' ? 12 : f.type === 'rich' ? 7 : 3"
          class="min-h-24"
          @update:model-value="values[f.name] = $event"
        />
        <AppSelect
          v-else-if="f.type === 'select' || f.type === 'industry'"
          :model-value="str(values[f.name])"
          :options="f.type === 'industry' ? industryOptions : (f.options ?? [])"
          placeholder="Choose…"
          @update:model-value="values[f.name] = $event || null"
        />
        <ManageUpload
          v-else-if="f.type === 'image' || f.type === 'audio'"
          v-model="values[f.name] as string | null"
          :kind="f.type"
          :use="f.use!"
          :label="f.label"
          :describedby="field.describedby"
          @error="errors[f.name] = $event"
        />
        <AppInput
          v-else
          :model-value="f.type === 'time' ? str(values[f.name]).slice(0, 5) : str(values[f.name])"
          :type="inputType(f.type)"
          :placeholder="f.placeholder"
          :inputmode="f.type === 'number' ? 'decimal' : undefined"
          @update:model-value="values[f.name] = $event"
        />
      </AppField>
    </section>

    <p v-if="formError" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
      {{ formError }}
    </p>

    <ManageActionBar>
      <AppButton type="submit" variant="brand" size="default" :disabled="!!saving">
        <Icon
          v-if="saving && saving === (retired ? 'draft' : 'in_review')"
          name="lucide:loader-circle"
          class="size-4 animate-spin"
        />
        {{ retired ? 'Reopen as a draft' : 'Send for review' }}
      </AppButton>
      <AppButton v-if="!retired" type="button" size="default" :disabled="!!saving" @click="save('draft')">
        <Icon v-if="saving === 'draft'" name="lucide:loader-circle" class="size-4 animate-spin" />
        Save draft
      </AppButton>
      <AppButton
        v-if="!isNew && !retired"
        type="button"
        size="default"
        variant="ghost"
        :disabled="!!saving"
        @click="save(retiredStatus(props.kind))"
      >
        Withdraw
      </AppButton>
    </ManageActionBar>
  </form>
</template>
