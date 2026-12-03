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
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { Textarea } from '~/components/ui/textarea'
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
const emit = defineEmits<{ saved: [result: ManageSaved] }>()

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
    const { message, field } = manageError(err, 'That didn’t save. Please try again.')
    if (field && field in values) errors[field] = message
    else formError.value = message
    haptic.error()
  } finally {
    saving.value = null
  }
}
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit.prevent="save(retired ? 'draft' : 'in_review')">
    <div
      v-if="live"
      class="rounded-[var(--radius-card)] border border-amber-500/30 bg-amber-500/10 p-4 text-sm"
      role="note"
    >
      This {{ label }} is live. Saving a change takes it off the site until SO-TIER staff approve it again.
    </div>

    <section v-if="canPickPartner || (needsPartner && isNew)" class="card-surface p-4 sm:p-5">
      <Field>
        <FieldLabel :for="idFor('partner')">Submitting for</FieldLabel>
        <select
          :id="idFor('partner')"
          v-model="partnerChoice"
          class="glass-field h-11 w-full rounded-[var(--radius-control)] px-3 text-base"
        >
          <option v-if="!needsPartner" :value="null">Just me</option>
          <option v-for="p in props.partners" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <FieldDescription v-if="!needsPartner">
          Choose your organization to let its other people edit this too.
        </FieldDescription>
      </Field>
    </section>

    <section class="card-surface grid gap-5 p-4 sm:grid-cols-2 sm:p-6">
      <Field
        v-for="f in fields"
        :key="f.name"
        :data-invalid="!!errors[f.name] || undefined"
        :orientation="f.type === 'checkbox' ? 'horizontal' : 'vertical'"
        :class="f.wide || f.type === 'rich' ? 'sm:col-span-2' : ''"
      >
        <template v-if="f.type === 'checkbox'">
          <input
            :id="idFor(f.name)"
            v-model="values[f.name]"
            type="checkbox"
            class="size-5 shrink-0 accent-[var(--color-brand-navy)] dark:accent-[var(--color-brand-aqua)]"
          />
          <FieldLabel :for="idFor(f.name)" class="font-normal">{{ f.label }}</FieldLabel>
        </template>
        <template v-else>
          <FieldLabel :for="idFor(f.name)">
            {{ f.label }}
            <span v-if="f.required" class="text-destructive" aria-hidden="true">*</span>
          </FieldLabel>
          <Textarea
            v-if="f.type === 'rich' || f.type === 'textarea'"
            :id="idFor(f.name)"
            :model-value="str(values[f.name])"
            :rows="f.name === 'transcript' ? 12 : f.type === 'rich' ? 7 : 3"
            class="glass-field min-h-24 rounded-2xl text-base"
            :aria-invalid="!!errors[f.name] || undefined"
            :aria-describedby="f.hint ? `${idFor(f.name)}-hint` : undefined"
            @update:model-value="values[f.name] = $event"
          />
          <select
            v-else-if="f.type === 'select' || f.type === 'industry'"
            :id="idFor(f.name)"
            :value="str(values[f.name])"
            class="glass-field h-11 w-full rounded-[var(--radius-control)] px-3 text-base"
            :aria-invalid="!!errors[f.name] || undefined"
            @change="values[f.name] = ($event.target as HTMLSelectElement).value || null"
          >
            <option value="">Choose…</option>
            <template v-if="f.type === 'industry'">
              <option v-for="i in industries" :key="i.id" :value="String(i.id)">{{ i.name }}</option>
            </template>
            <option v-for="o in f.options ?? []" v-else :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <ManageUpload
            v-else-if="f.type === 'image' || f.type === 'audio'"
            v-model="values[f.name] as string | null"
            :kind="f.type"
            :use="f.use!"
            :label="f.label"
            :describedby="f.hint ? `${idFor(f.name)}-hint` : undefined"
            @error="errors[f.name] = $event"
          />
          <Input
            v-else
            :id="idFor(f.name)"
            :model-value="f.type === 'time' ? str(values[f.name]).slice(0, 5) : str(values[f.name])"
            :type="inputType(f.type)"
            :placeholder="f.placeholder"
            :inputmode="f.type === 'number' ? 'decimal' : undefined"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
            :aria-invalid="!!errors[f.name] || undefined"
            :aria-describedby="f.hint ? `${idFor(f.name)}-hint` : undefined"
            @update:model-value="values[f.name] = $event"
          />
          <FieldDescription v-if="f.hint" :id="`${idFor(f.name)}-hint`">{{ f.hint }}</FieldDescription>
        </template>
        <FieldError v-if="errors[f.name]" :errors="[errors[f.name]!]" />
      </Field>
    </section>

    <p v-if="formError" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
      {{ formError }}
    </p>

    <div
      class="sticky bottom-[calc(var(--toolbar-h)+var(--safe-bottom)+1.25rem)] z-10 flex flex-wrap items-center gap-2 lg:bottom-4"
    >
      <div class="glass flex w-full flex-wrap items-center gap-2 rounded-[1.75rem] p-2 sm:w-auto">
        <AppButton type="submit" variant="brand" size="default" class="flex-1 sm:flex-none" :disabled="!!saving">
          <Icon
            v-if="saving && saving === (retired ? 'draft' : 'in_review')"
            name="lucide:loader-circle"
            class="size-4 animate-spin"
          />
          {{ retired ? 'Reopen as a draft' : 'Send for review' }}
        </AppButton>
        <AppButton
          v-if="!retired"
          type="button"
          size="default"
          class="flex-1 sm:flex-none"
          :disabled="!!saving"
          @click="save('draft')"
        >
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
      </div>
    </div>
  </form>
</template>
