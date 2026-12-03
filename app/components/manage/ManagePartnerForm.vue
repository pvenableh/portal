<script setup lang="ts">
/**
 * ManagePartnerForm: a partner's public profile (name, description, contacts, logo, search phrases) and its services.
 * Changes go live when saved (staff see a log of them). Only changed fields are sent.
 *
 *   <ManagePartnerForm :profile="profile" @saved="refresh" />
 */
import { toast } from 'vue-sonner'
import { FieldError } from '~/components/ui/field'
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
      <AppField id="partner-name" label="Organization name" class="sm:col-span-2" :error="errors.partner">
        <AppInput v-model="draft.partner" />
      </AppField>
      <AppField
        id="partner-description"
        label="About"
        hint="Leave a blank line between paragraphs."
        class="sm:col-span-2"
        :error="errors.description"
      >
        <AppTextarea v-model="draft.description" :rows="7" />
      </AppField>
      <AppField
        v-for="f in TEXT_FIELDS"
        :id="`partner-${f.name}`"
        :key="f.name"
        :label="f.label"
        :class="'wide' in f ? 'sm:col-span-2' : ''"
        :error="errors[f.name]"
      >
        <AppInput
          :model-value="draft[f.name] ?? ''"
          :type="f.type"
          @update:model-value="draft[f.name] = String($event)"
        />
      </AppField>
      <AppField label="Logo" class="sm:col-span-2" :control="false" :error="errors.logo">
        <ManageUpload v-model="draft.logo" kind="image" use="logos" label="Logo" @error="errors.logo = $event" />
      </AppField>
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
      <AppField
        id="partner-phrases"
        label="Search phrases"
        hint="One per line: what someone might type when they’re looking for you."
        :error="errors.phrases"
      >
        <AppTextarea v-model="draft.phrases" :rows="4" placeholder="small business loans&#10;site selection help" />
      </AppField>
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
