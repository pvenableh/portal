<script setup lang="ts">
/**
 * ManageIntegrationConnect: the "Connect a calendar" sheet. Pick what to connect, fill in the fields that provider
 * declares (from the server's provider list, never hard-coded here), Test, then Save. Save stays off until a test of
 * exactly these values passed. Errors are the routes' own sentences, next to their field when they name one.
 *
 *   <ManageIntegrationConnect v-model:open="open" :providers="list.providers" :secrets-ready="list.secretsReady"
 *     :api="api" @created="added" />
 *
 * `provider` opens it on one provider (styleguide).
 */
import { toast } from 'vue-sonner'
import type { IntegrationProviderInfo, IntegrationTestResult, ManageIntegration } from '#shared/types/integrations'

const props = defineProps<{
  providers: IntegrationProviderInfo[]
  secretsReady: boolean
  api: IntegrationApi
  provider?: IntegrationProviderInfo['id']
}>()
const emit = defineEmits<{ created: [item: ManageIntegration] }>()
const open = defineModel<boolean>('open', { default: false })
const haptic = useHaptic()

const chosen = ref<IntegrationProviderInfo['id'] | null>(null)
const provider = computed(() => props.providers.find((p) => p.id === chosen.value) ?? null)
const fields = computed(() => (provider.value ? providerFields(provider.value) : { settings: [], secret: null }))
const values = reactive<Record<string, string>>({})
const label = ref('')
const errors = reactive<Record<string, string | null>>({})
const formError = ref<string | null>(null)
const busy = ref<'test' | 'save' | null>(null)
const result = ref<IntegrationTestResult | null>(null)
const testedFor = ref<string | null>(null)

const body = computed(() => (provider.value ? connectBody(provider.value, values, label.value) : null))
const fingerprint = computed(() => JSON.stringify(body.value))
const blockedByKey = computed(() => !!provider.value?.needsSecret && !props.secretsReady)
const canSave = computed(
  () => !!result.value?.ok && testedFor.value === fingerprint.value && !blockedByKey.value && !busy.value,
)

function reset(id: IntegrationProviderInfo['id'] | null) {
  chosen.value = id
  for (const k of Object.keys(values)) delete values[k]
  for (const k of Object.keys(errors)) delete errors[k]
  label.value = ''
  formError.value = null
  result.value = null
  testedFor.value = null
}

watch(open, (now) => {
  if (now) reset(props.provider ?? (props.providers.length === 1 ? props.providers[0]!.id : null))
})
// A change after a test means the test no longer covers what would be saved.
watch(fingerprint, () => {
  if (testedFor.value && testedFor.value !== fingerprint.value) result.value = null
})

const idFor = (key: string) => `connect-${key}`
const inputType = (kind: string) => (kind === 'url' ? 'url' : kind === 'secret' ? 'password' : 'text')

function showError(err: unknown, fallback: string) {
  const { message, field } = manageError(err, fallback)
  const keys = [...fields.value.settings.map((f) => f.key), fields.value.secret?.key, 'label'].filter(Boolean)
  // The routes name `secret` for the key and the config keys for settings.
  const target = field === 'secret' ? fields.value.secret?.key : field
  if (target && keys.includes(target)) errors[target] = message
  else formError.value = message
  haptic.error()
}

function clearErrors() {
  for (const k of Object.keys(errors)) errors[k] = null
  formError.value = null
}

function missing(): boolean {
  let first: string | null = null
  for (const f of [...fields.value.settings, ...(fields.value.secret ? [fields.value.secret] : [])]) {
    if (f.required && !(values[f.key] ?? '').trim()) {
      errors[f.key] = f.kind === 'secret' ? 'Add the key.' : `Add the ${f.label.toLowerCase()}.`
      first ??= f.key
    }
  }
  if (first) {
    haptic.error()
    nextTick(() => document.getElementById(idFor(first!))?.focus())
  }
  return !!first
}

async function test() {
  if (!body.value) return
  clearErrors()
  if (missing()) return
  busy.value = 'test'
  const tested = fingerprint.value
  try {
    result.value = await props.api.test(body.value)
    testedFor.value = tested
    if (result.value.ok) haptic.success()
    else haptic.error()
  } catch (err) {
    result.value = null
    showError(err, 'The test didn’t run. Please try again.')
  } finally {
    busy.value = null
  }
}

async function save() {
  if (!body.value || !canSave.value) return
  clearErrors()
  busy.value = 'save'
  try {
    const item = await props.api.create(body.value)
    haptic.success()
    toast.success('Connected. Its events come in at the next sync (or use Sync now), and wait for review.')
    emit('created', item)
    open.value = false
  } catch (err) {
    showError(err, 'That didn’t save. Please try again.')
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <AppSheet
    v-model:open="open"
    :title="provider ? `Connect ${provider.name}` : 'Connect a calendar'"
    :description="
      provider
        ? provider.description
        : 'Events from a connected calendar are imported for SO-TIER to review before they go live.'
    "
    :detents="[0.92]"
  >
    <!-- 1. What to connect -->
    <ul v-if="!provider" class="ios-group" aria-label="What to connect">
      <li v-for="p in props.providers" :key="p.id">
        <button
          type="button"
          class="ios-press flex min-h-11 w-full items-center gap-3 px-4 py-3 text-left hover:bg-foreground/[0.03]"
          @click="reset(p.id)"
        >
          <span
            class="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/[0.06] text-ink-muted"
            aria-hidden="true"
          >
            <Icon :name="`lucide:${PROVIDER_ICON[p.id] ?? 'plug'}`" class="size-5" />
          </span>
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="font-regular">{{ p.name }}</span>
            <span class="text-sm text-ink-muted">{{ p.description }}</span>
          </span>
          <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </button>
      </li>
    </ul>

    <!-- 2. Its fields, a test, then save -->
    <form v-else class="flex flex-col gap-4 pb-2" novalidate @submit.prevent="canSave ? save() : test()">
      <button
        v-if="!props.provider && props.providers.length > 1"
        type="button"
        class="ios-press -ml-1 inline-flex min-h-11 w-fit items-center gap-0.5 rounded-full px-1 text-sm text-ink-muted hover:text-foreground"
        @click="reset(null)"
      >
        <Icon name="lucide:chevron-left" class="size-4" />
        Something else
      </button>

      <AppField
        v-for="f in fields.settings"
        :id="idFor(f.key)"
        :key="f.key"
        :label="f.label"
        :hint="f.hint"
        :required="f.required"
        :error="errors[f.key]"
      >
        <AppInput
          v-model="values[f.key]"
          :type="inputType(f.kind)"
          :inputmode="f.kind === 'number' ? 'numeric' : f.kind === 'url' ? 'url' : undefined"
          :placeholder="f.placeholder"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
      </AppField>

      <AppField
        v-if="fields.secret"
        :id="idFor(fields.secret.key)"
        :label="fields.secret.label"
        :hint="fields.secret.hint"
        :required="fields.secret.required"
        :error="errors[fields.secret.key]"
      >
        <AppInput
          v-model="values[fields.secret.key]"
          type="password"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
      </AppField>

      <AppField
        :id="idFor('label')"
        label="Name (optional)"
        hint="What your organization calls it, if it has more than one."
        :error="errors.label"
      >
        <AppInput v-model="label" maxlength="80" placeholder="Main calendar" />
      </AppField>

      <p
        v-if="blockedByKey"
        class="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
        role="note"
      >
        Keys can’t be stored on this site yet, so this can be tested but not saved. SO-TIER staff are setting it up.
      </p>

      <div
        v-if="result"
        class="rounded-2xl px-4 py-3 text-sm"
        :class="
          result.ok ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200' : 'bg-destructive/10 text-destructive'
        "
        role="status"
      >
        <p class="flex gap-2">
          <Icon
            :name="result.ok ? 'lucide:circle-check' : 'lucide:circle-x'"
            class="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          {{ testLine(result) }}
        </p>
        <ul v-if="result.ok && result.sample.length" class="mt-2 flex flex-col gap-1 pl-6 text-ink-muted">
          <li v-for="(s, i) in result.sample.slice(0, 3)" :key="i" class="truncate">{{ s.date }} · {{ s.title }}</li>
        </ul>
      </div>

      <p v-if="formError" class="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {{ formError }}
      </p>
    </form>

    <template v-if="provider" #footer>
      <div class="flex flex-col gap-2 pb-2">
        <p v-if="!canSave && !blockedByKey" class="text-sm text-ink-muted">
          Test it first: Save turns on once it works.
        </p>
        <div class="flex flex-wrap justify-end gap-2">
          <AppButton size="default" class="min-h-11 flex-1 sm:flex-none" :disabled="!!busy" @click="test">
            <Icon
              :name="busy === 'test' ? 'lucide:loader-circle' : 'lucide:plug-zap'"
              class="size-4"
              :class="{ 'animate-spin': busy === 'test' }"
            />
            Test
          </AppButton>
          <AppButton
            variant="brand"
            size="default"
            class="min-h-11 flex-1 sm:flex-none"
            :disabled="!canSave"
            @click="save"
          >
            <Icon v-if="busy === 'save'" name="lucide:loader-circle" class="size-4 animate-spin" />
            Save
          </AppButton>
        </div>
      </div>
    </template>
  </AppSheet>
</template>
