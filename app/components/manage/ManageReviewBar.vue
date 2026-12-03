<script setup lang="ts">
/**
 * ManageReviewBar: a review's decision in the sticky action bar the forms use. In review: Approve (and next) and
 * Return; live: Take off the site. Return and Take off open a sheet for the note (needed to return, optional to take
 * off); the sheet closes as the decision is sent.
 *
 *   <ManageReviewBar status="in_review" :busy="busy" has-next @approve="…" @return="(note) => …" @unpublish="(note) => …" />
 *
 * `preview` keeps the bar in place (styleguide).
 */
import type { ReviewAction } from '#shared/utils/manage'

const props = withDefaults(
  defineProps<{ status: string; busy?: ReviewAction | null; hasNext?: boolean; preview?: boolean }>(),
  { busy: null, hasNext: false, preview: false },
)
const emit = defineEmits<{ approve: []; return: [note: string]; unpublish: [note: string | null] }>()
const haptic = useHaptic()

const sheet = ref<'return' | 'unpublish' | null>(null)
const open = computed({
  get: () => !!sheet.value,
  set: (v: boolean) => {
    if (!v) sheet.value = null
  },
})
const note = ref('')
const noteError = ref<string | null>(null)
const next = computed(() => (props.hasNext ? ' and next' : ''))

function ask(what: 'return' | 'unpublish') {
  noteError.value = null
  sheet.value = what
}
function send() {
  const text = note.value.trim()
  if (sheet.value === 'return') {
    if (!text) {
      noteError.value = 'Say what needs to change: the note goes back to the person who sent it.'
      haptic.error()
      return
    }
    emit('return', text)
  } else emit('unpublish', text || null)
  // The page is reused when the next item opens: start it with an empty note.
  note.value = ''
  sheet.value = null
}
const spin = (a: ReviewAction) => (props.busy === a ? 'lucide:loader-circle' : null)
</script>

<template>
  <ManageActionBar v-if="props.status === 'in_review' || props.status === 'published'" :sticky="!props.preview">
    <template v-if="props.status === 'in_review'">
      <AppButton variant="brand" size="default" :disabled="!!props.busy" @click="emit('approve')">
        <Icon
          :name="spin('approve') ?? 'lucide:check'"
          class="size-4"
          :class="{ 'animate-spin': props.busy === 'approve' }"
        />
        Approve{{ next }}
      </AppButton>
      <AppButton size="default" :disabled="!!props.busy" aria-haspopup="dialog" @click="ask('return')">
        <Icon
          :name="spin('return') ?? 'lucide:undo-2'"
          class="size-4"
          :class="{ 'animate-spin': props.busy === 'return' }"
        />
        Return
      </AppButton>
    </template>
    <AppButton v-else size="default" :disabled="!!props.busy" aria-haspopup="dialog" @click="ask('unpublish')">
      <Icon
        :name="spin('unpublish') ?? 'lucide:eye-off'"
        class="size-4"
        :class="{ 'animate-spin': props.busy === 'unpublish' }"
      />
      Take off the site
    </AppButton>
    <!-- Teleported: the sheet takes no room in the bar. -->
    <AppSheet
      v-model:open="open"
      :title="sheet === 'unpublish' ? 'Take off the site' : 'Return with a note'"
      :description="
        sheet === 'unpublish'
          ? 'It goes back to a draft. A note is optional.'
          : 'It goes back to a draft, and the person who sent it sees your note.'
      "
      :detents="[0.6, 0.92]"
    >
      <AppField
        id="review-note"
        :label="sheet === 'unpublish' ? 'Note (optional)' : 'What needs to change'"
        :error="noteError"
      >
        <AppTextarea v-model="note" :rows="5" />
      </AppField>
      <template #footer>
        <div class="flex flex-wrap justify-end gap-2">
          <AppButton size="default" class="min-h-11 flex-1 sm:flex-none" @click="open = false">Cancel</AppButton>
          <AppButton variant="brand" size="default" class="min-h-11 flex-1 sm:flex-none" @click="send">
            {{ sheet === 'unpublish' ? 'Take off the site' : `Return${next}` }}
          </AppButton>
        </div>
      </template>
    </AppSheet>
  </ManageActionBar>
</template>
