<script setup lang="ts">
/**
 * ManageIntegrationKey: the "Replace the key" sheet for a saved connection. A stored key is never shown, only its last
 * four characters; it can only be replaced. The new key is tested with the connection's own settings first, then saved.
 *
 *   <ManageIntegrationKey v-model:open="open" :item="item" :provider="info" :secrets-ready="ready" :api="api"
 *     @saved="updated" />
 */
import { toast } from 'vue-sonner'
import type { IntegrationProviderInfo, IntegrationTestResult, ManageIntegration } from '#shared/types/integrations'

const props = defineProps<{
  item: ManageIntegration
  provider: IntegrationProviderInfo
  secretsReady: boolean
  api: IntegrationApi
}>()
const emit = defineEmits<{ saved: [item: ManageIntegration] }>()
const open = defineModel<boolean>('open', { default: false })
const haptic = useHaptic()

const field = computed(() => providerFields(props.provider).secret)
const key = ref('')
const error = ref<string | null>(null)
const busy = ref<'test' | 'save' | null>(null)
const result = ref<IntegrationTestResult | null>(null)
const testedFor = ref<string | null>(null)
const hint = computed(() => keyHint(props.item))
const canSave = computed(
  () => !!result.value?.ok && testedFor.value === key.value.trim() && props.secretsReady && !busy.value,
)

watch(open, (now) => {
  if (!now) return
  key.value = ''
  error.value = null
  result.value = null
  testedFor.value = null
})
watch(key, (k) => {
  if (testedFor.value !== null && testedFor.value !== k.trim()) result.value = null
})

async function test() {
  error.value = null
  const secret = key.value.trim()
  if (!secret) {
    error.value = 'Add the new key.'
    haptic.error()
    return
  }
  busy.value = 'test'
  try {
    result.value = await props.api.test({
      provider: props.item.provider,
      label: props.item.label,
      config: props.item.config ?? {},
      secret,
    })
    testedFor.value = secret
    if (result.value.ok) haptic.success()
    else haptic.error()
  } catch (err) {
    error.value = manageError(err, 'The test didn’t run. Please try again.').message
    haptic.error()
  } finally {
    busy.value = null
  }
}

async function save() {
  if (!canSave.value) return
  busy.value = 'save'
  try {
    const item = await props.api.update(props.item.id, { secret: key.value.trim() })
    haptic.success()
    toast.success('Key replaced. The old one is gone.')
    emit('saved', item)
    open.value = false
  } catch (err) {
    error.value = manageError(err, 'That didn’t save. Please try again.').message
    haptic.error()
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <AppSheet
    v-model:open="open"
    title="Replace the key"
    :description="`For ${integrationTitle(props.item)}. The key in use${hint ? ` (${hint})` : ''} can’t be shown; type the new one.`"
    :detents="[0.75, 0.92]"
  >
    <form class="flex flex-col gap-4 pb-2" novalidate @submit.prevent="canSave ? save() : test()">
      <AppField id="integration-key" :label="field?.label ?? 'API key'" :hint="field?.hint" required :error="error">
        <AppInput v-model="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" />
      </AppField>
      <p
        v-if="!props.secretsReady"
        class="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
        role="note"
      >
        Keys can’t be stored on this site yet. SO-TIER staff are setting it up.
      </p>
      <p
        v-if="result"
        class="flex gap-2 rounded-2xl px-4 py-3 text-sm"
        :class="
          result.ok ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200' : 'bg-destructive/10 text-destructive'
        "
        role="status"
      >
        <Icon
          :name="result.ok ? 'lucide:circle-check' : 'lucide:circle-x'"
          class="mt-0.5 size-4 shrink-0"
          aria-hidden="true"
        />
        {{ testLine(result) }}
      </p>
    </form>
    <template #footer>
      <div class="flex flex-wrap justify-end gap-2 pb-2">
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
    </template>
  </AppSheet>
</template>
