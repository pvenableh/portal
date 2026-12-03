<script setup lang="ts">
/**
 * ManagePartnerForm: a partner's public profile (name, description, contacts, logo, search phrases) and its services.
 * Changes go live when saved (staff see a log of them). Only changed fields are sent.
 *
 *   <ManagePartnerForm :profile="profile" @saved="refresh" />
 */
import { toast } from 'vue-sonner'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { Textarea } from '~/components/ui/textarea'
import { MANAGE_LIMITS, partnerProfileInput } from '#shared/utils/manage'
import type { ManagePartnerProfile } from '#shared/types/manage'

const props = defineProps<{ profile: ManagePartnerProfile }>()
const emit = defineEmits<{ saved: [] }>()
const haptic = useHaptic()

const draft = reactive({ ...props.profile.values, phrases: props.profile.values.search_phrases.join('\n') })
const errors = reactive<Record<string, string | null>>({})
const formError = ref<string | null>(null)
const saving = ref(false)

const TEXT_FIELDS = [
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'website', label: 'Website', type: 'url', wide: true },
  { name: 'address', label: 'Street address', type: 'text', wide: true },
  { name: 'address_two', label: 'Address line 2', type: 'text', wide: true },
  { name: 'city', label: 'City', type: 'text' },
  { name: 'state', label: 'State', type: 'text' },
  { name: 'zip', label: 'ZIP', type: 'text' },
] as const

function toggleService(id: string) {
  const i = draft.services.indexOf(id)
  if (i >= 0) draft.services.splice(i, 1)
  else if (draft.services.length < MANAGE_LIMITS.services) draft.services.push(id)
  haptic.selection()
}

async function save() {
  for (const k of Object.keys(errors)) errors[k] = null
  formError.value = null
  const blank = (v: string | null) => (v && v.trim() ? v.trim() : null)
  const body = {
    partner: draft.partner,
    description: blank(draft.description),
    email: blank(draft.email),
    phone: blank(draft.phone),
    website: blank(draft.website),
    address: blank(draft.address),
    address_two: blank(draft.address_two),
    city: blank(draft.city),
    state: blank(draft.state),
    zip: blank(draft.zip),
    logo: draft.logo,
    search_phrases: draft.phrases
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    services: [...draft.services],
  }
  const check = partnerProfileInput.safeParse(body)
  if (!check.success) {
    const { field, message } = firstIssue(check.error)
    if (field) errors[field === 'search_phrases' ? 'phrases' : field] = message
    else formError.value = message
    haptic.error()
    return
  }
  saving.value = true
  try {
    const res = await $fetch<{ changed: string[] }>(`/api/manage/partners/${props.profile.id}`, {
      method: 'PATCH',
      body,
    })
    haptic.success()
    toast.success(res.changed.length ? 'Profile updated. It’s live now.' : 'No changes to save.')
    emit('saved')
  } catch (err) {
    const { message, field } = manageError(err, 'The profile didn’t save. Please try again.')
    if (field) errors[field] = message
    else formError.value = message
    haptic.error()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit.prevent="save">
    <section class="card-surface grid gap-5 p-4 sm:grid-cols-2 sm:p-6" aria-label="Profile">
      <Field class="sm:col-span-2" :data-invalid="!!errors.partner || undefined">
        <FieldLabel for="partner-name">Organization name</FieldLabel>
        <Input
          id="partner-name"
          v-model="draft.partner"
          class="glass-field h-11 rounded-[var(--radius-control)] text-base"
        />
        <FieldError v-if="errors.partner" :errors="[errors.partner]" />
      </Field>
      <Field class="sm:col-span-2" :data-invalid="!!errors.description || undefined">
        <FieldLabel for="partner-description">About</FieldLabel>
        <Textarea
          id="partner-description"
          v-model="draft.description"
          :rows="7"
          class="glass-field rounded-2xl text-base"
        />
        <FieldDescription>Leave a blank line between paragraphs.</FieldDescription>
        <FieldError v-if="errors.description" :errors="[errors.description]" />
      </Field>
      <Field
        v-for="f in TEXT_FIELDS"
        :key="f.name"
        :class="'wide' in f ? 'sm:col-span-2' : ''"
        :data-invalid="!!errors[f.name] || undefined"
      >
        <FieldLabel :for="`partner-${f.name}`">{{ f.label }}</FieldLabel>
        <Input
          :id="`partner-${f.name}`"
          :model-value="draft[f.name] ?? ''"
          :type="f.type"
          class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          @update:model-value="draft[f.name] = String($event)"
        />
        <FieldError v-if="errors[f.name]" :errors="[errors[f.name]!]" />
      </Field>
      <Field class="sm:col-span-2" :data-invalid="!!errors.logo || undefined">
        <FieldLabel>Logo</FieldLabel>
        <ManageUpload v-model="draft.logo" kind="image" use="logos" label="Logo" @error="errors.logo = $event" />
        <FieldError v-if="errors.logo" :errors="[errors.logo]" />
      </Field>
    </section>

    <section class="card-surface flex flex-col gap-4 p-4 sm:p-6" aria-labelledby="services-h">
      <div>
        <h3 id="services-h" class="font-regular">Services</h3>
        <p class="text-sm text-ink-muted">What visitors can come to you for. Up to {{ MANAGE_LIMITS.services }}.</p>
      </div>
      <div class="flex flex-wrap gap-2" role="group" aria-labelledby="services-h">
        <button
          v-for="s in profile.serviceOptions"
          :key="s.id"
          type="button"
          class="ios-press rounded-full border px-3.5 py-2 text-sm transition-colors"
          :class="
            draft.services.includes(s.id)
              ? 'border-transparent bg-brand-navy text-white dark:bg-brand-aqua dark:text-brand-navy'
              : 'border-border hover:bg-foreground/[0.04]'
          "
          :aria-pressed="draft.services.includes(s.id)"
          @click="toggleService(s.id)"
        >
          <Icon v-if="draft.services.includes(s.id)" name="lucide:check" class="mr-1 inline size-4 align-[-3px]" />
          {{ s.name }}
        </button>
      </div>
      <FieldError v-if="errors.services" :errors="[errors.services]" />
      <Field :data-invalid="!!errors.phrases || undefined">
        <FieldLabel for="partner-phrases">Search phrases</FieldLabel>
        <Textarea
          id="partner-phrases"
          v-model="draft.phrases"
          :rows="4"
          class="glass-field rounded-2xl text-base"
          placeholder="small business loans&#10;site selection help"
        />
        <FieldDescription>One per line: what someone might type when they’re looking for you.</FieldDescription>
        <FieldError v-if="errors.phrases" :errors="[errors.phrases]" />
      </Field>
    </section>

    <p v-if="formError" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
      {{ formError }}
    </p>
    <div class="flex flex-wrap items-center gap-3">
      <AppButton type="submit" variant="brand" size="default" :disabled="saving">
        <Icon v-if="saving" name="lucide:loader-circle" class="size-4 animate-spin" />
        Save profile
      </AppButton>
      <p class="text-sm text-ink-muted">Changes go live when you save.</p>
    </div>
  </form>
</template>
