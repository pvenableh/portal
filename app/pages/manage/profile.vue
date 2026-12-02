<script setup lang="ts">
// /manage/profile: your own Southern Tier 8 profile (the st8-auth layer's profile API, shared by Insider and Summit):
// name, title, company, website and photo.
import { toast } from 'vue-sonner'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'

definePageMeta({ layout: 'manage' })
useSeoMeta({ title: 'Your profile', robots: 'noindex' })

const { data, save, uploadAvatar, removeAvatar } = await useOwnProfile()
const avatarUrl = useAvatarUrl()
const haptic = useHaptic()
const KEYS = ['first_name', 'last_name', 'title', 'company', 'website'] as const
const draft = reactive(
  Object.fromEntries(KEYS.map((k) => [k, data.value?.profile[k] ?? ''])) as Record<(typeof KEYS)[number], string>,
)
const error = ref<string | null>(null)
const saving = ref(false)
const photoBusy = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

async function submit() {
  if (!data.value) return
  error.value = null
  const update = Object.fromEntries(
    KEYS.filter((k) => (draft[k].trim() || null) !== (data.value!.profile[k] ?? null)).map((k) => [
      k,
      draft[k].trim() || null,
    ]),
  )
  saving.value = true
  try {
    await save(update)
    haptic.success()
    toast.success(Object.keys(update).length ? 'Profile saved.' : 'No changes to save.')
  } catch (err) {
    error.value = manageError(err, 'Your profile didn’t save.').message
    haptic.error()
  } finally {
    saving.value = false
  }
}

async function pickPhoto(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!file) return
  photoBusy.value = true
  try {
    await uploadAvatar(await downscaleImage(file, 1024))
    toast.success('Photo updated.')
  } catch (err) {
    toast.error(manageError(err, 'That photo didn’t upload.').message)
  } finally {
    photoBusy.value = false
  }
}
async function dropPhoto() {
  photoBusy.value = true
  try {
    await removeAvatar()
  } finally {
    photoBusy.value = false
  }
}
</script>

<template>
  <div>
    <ManageHeading eyebrow="Account" title="Your profile" back="/manage">
      One Southern Tier 8 account works on SO-TIER, Industry Insider and the Summit. Changes here show on all of them.
    </ManageHeading>
    <div v-if="data" class="flex max-w-2xl flex-col gap-6">
      <section class="ios-group flex flex-wrap items-center gap-5 p-4 sm:p-6" aria-label="Photo">
        <span
          class="grid size-20 place-items-center overflow-hidden rounded-full bg-brand-navy text-2xl font-bold text-brand-aqua"
        >
          <img
            v-if="data.profile.avatar"
            :src="avatarUrl(data.profile.avatar, 160)"
            alt=""
            class="size-full object-cover"
          />
          <Icon v-else name="lucide:user-round" class="size-8" />
        </span>
        <div class="flex flex-col gap-2">
          <p class="text-sm text-ink-muted">{{ data.profile.email }}</p>
          <div class="flex flex-wrap gap-2">
            <input
              ref="fileInput"
              type="file"
              class="sr-only"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Choose a photo"
              @change="pickPhoto"
            />
            <AppButton size="sm" :disabled="photoBusy" @click="fileInput?.click()">
              {{ data.profile.avatar ? 'Change photo' : 'Add a photo' }}
            </AppButton>
            <AppButton v-if="data.profile.avatar" size="sm" variant="ghost" :disabled="photoBusy" @click="dropPhoto">
              Remove
            </AppButton>
          </div>
        </div>
      </section>
      <form class="ios-group grid gap-5 p-4 sm:grid-cols-2 sm:p-6" novalidate @submit.prevent="submit">
        <Field>
          <FieldLabel for="pf-first">First name</FieldLabel>
          <Input
            id="pf-first"
            v-model="draft.first_name"
            autocomplete="given-name"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          />
        </Field>
        <Field>
          <FieldLabel for="pf-last">Last name</FieldLabel>
          <Input
            id="pf-last"
            v-model="draft.last_name"
            autocomplete="family-name"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          />
        </Field>
        <Field>
          <FieldLabel for="pf-title">Job title</FieldLabel>
          <Input
            id="pf-title"
            v-model="draft.title"
            autocomplete="organization-title"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          />
        </Field>
        <Field>
          <FieldLabel for="pf-company">Company</FieldLabel>
          <Input
            id="pf-company"
            v-model="draft.company"
            autocomplete="organization"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          />
        </Field>
        <Field class="sm:col-span-2">
          <FieldLabel for="pf-website">Website</FieldLabel>
          <Input
            id="pf-website"
            v-model="draft.website"
            type="url"
            placeholder="https://"
            class="glass-field h-11 rounded-[var(--radius-control)] text-base"
          />
          <FieldDescription>Your email and password are changed from the sign-in page.</FieldDescription>
        </Field>
        <FieldError v-if="error" :errors="[error]" class="sm:col-span-2" />
        <div class="sm:col-span-2">
          <AppButton type="submit" variant="brand" size="default" :disabled="saving">
            <Icon v-if="saving" name="lucide:loader-circle" class="size-4 animate-spin" />
            Save profile
          </AppButton>
        </div>
      </form>
    </div>
  </div>
</template>
