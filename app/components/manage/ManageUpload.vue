<script setup lang="ts">
/**
 * ManageUpload: one image or MP3 for a /manage form. The model is the file's current id (kept), an upload ticket from
 * POST /api/manage/media (a new file), or null (none). Images are scaled down in the browser first (≤2000px JPEG), and
 * the server re-encodes them anyway.
 *
 *   <ManageUpload v-model="values.image" kind="image" use="events" label="Image" />
 */
import type { ManageUpload } from '#shared/types/manage'
import type { MediaUse } from '~/utils/manageForms'

const props = defineProps<{ kind: 'image' | 'audio'; use: MediaUse; label: string; describedby?: string }>()
const model = defineModel<string | null | undefined>({ default: null })
const emit = defineEmits<{ error: [message: string | null] }>()

const assetUrl = useAssetUrl()
const input = ref<HTMLInputElement | null>(null)
const busy = ref(false)
const localPreview = ref<string | null>(null)
const fileName = ref<string | null>(null)

const isTicket = computed(() => !!model.value && model.value.includes('.'))
const preview = computed(() => {
  if (props.kind !== 'image' || !model.value) return null
  return isTicket.value ? localPreview.value : assetUrl(model.value)
})
const accept = computed(() => (props.kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'audio/mpeg,.mp3'))

async function choose(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!file) return
  busy.value = true
  emit('error', null)
  try {
    const body = new FormData()
    const blob = props.kind === 'image' && file.size > 1_500_000 ? await downscaleImage(file, 2000) : file
    body.append('file', blob, file.name)
    body.append('use', props.use)
    const res = await $fetch<ManageUpload>('/api/manage/media', { method: 'POST', body })
    if (localPreview.value) URL.revokeObjectURL(localPreview.value)
    localPreview.value = props.kind === 'image' ? URL.createObjectURL(blob) : null
    fileName.value = file.name
    model.value = res.ticket
  } catch (err) {
    emit('error', manageError(err, 'That upload didn’t work. Try again.').message)
  } finally {
    busy.value = false
  }
}

onBeforeUnmount(() => {
  if (localPreview.value) URL.revokeObjectURL(localPreview.value)
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-4">
    <div
      v-if="props.kind === 'image'"
      class="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-surface-sunken text-ink-muted"
    >
      <img v-if="preview" :src="preview" alt="" class="size-full object-cover" />
      <Icon v-else name="lucide:image" class="size-7" />
    </div>
    <div
      v-else
      class="flex min-w-0 items-center gap-2 rounded-2xl border border-border bg-surface-sunken px-3 py-2 text-sm"
    >
      <Icon name="lucide:file-audio" class="size-5 text-ink-muted" />
      <span class="truncate">{{ model ? (fileName ?? 'MP3 attached') : 'No MP3' }}</span>
    </div>
    <div class="flex flex-wrap gap-2">
      <input
        ref="input"
        type="file"
        class="sr-only"
        :accept="accept"
        :aria-label="props.label"
        :aria-describedby="props.describedby"
        @change="choose"
      />
      <AppButton type="button" size="sm" :disabled="busy" @click="input?.click()">
        <Icon
          :name="busy ? 'lucide:loader-circle' : 'lucide:upload'"
          class="size-4"
          :class="{ 'animate-spin': busy }"
        />
        {{ busy ? 'Uploading…' : model ? 'Replace' : 'Upload' }}
      </AppButton>
      <AppButton v-if="model && !busy" type="button" size="sm" variant="ghost" @click="model = null">Remove</AppButton>
    </div>
  </div>
</template>
