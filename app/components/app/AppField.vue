<script setup lang="ts">
/**
 * AppField: a label, one control, a hint and an error. It gives the control inside it its `id`, `aria-describedby`
 * (hint and error) and `aria-invalid`, so the App controls need none of that wiring themselves.
 *
 *   <AppField label="Email" hint="We’ll send them a link." :error="errors.email">
 *     <AppInput v-model="form.email" type="email" />
 *   </AppField>
 *   <AppField id="pp-partner" label="Partner" required :error="errors.partner"><AppSelect … /></AppField>
 *
 * `id` is generated when not given. For something that is not one labelled control (an upload, a group of buttons) pass
 * `:control="false"` (the label is then not tied to an id) and use the slot props: `v-slot="{ id, describedby, invalid }"`.
 * Slots: default, `label`, `hint`.
 */
import type { HTMLAttributes } from 'vue'
import { Field, FieldDescription, FieldError, FieldLabel } from '~/components/ui/field'

const props = withDefaults(
  defineProps<{
    label?: string
    id?: string
    hint?: string
    error?: string | null
    required?: boolean
    /** False when the slot is not a single control the label can point at. */
    control?: boolean
    class?: HTMLAttributes['class']
  }>(),
  {
    label: undefined,
    id: undefined,
    hint: undefined,
    error: undefined,
    required: false,
    control: true,
    class: undefined,
  },
)
const slots = useSlots()

const auto = useId()
const id = computed(() => props.id ?? auto)
const invalid = computed(() => !!props.error)
const hasHint = computed(() => !!props.hint || !!slots.hint)
const describedby = computed(
  () =>
    [hasHint.value && `${id.value}-hint`, invalid.value && `${id.value}-error`].filter(Boolean).join(' ') || undefined,
)
provide(APP_FIELD, { id, describedby, invalid })
</script>

<template>
  <Field :data-invalid="invalid || undefined" :class="props.class">
    <FieldLabel v-if="props.label || $slots.label" :for="props.control ? id : undefined">
      <slot name="label">{{ props.label }}</slot>
      <span v-if="props.required" class="text-destructive" aria-hidden="true">*</span>
    </FieldLabel>
    <slot :id="id" :describedby="describedby" :invalid="invalid" />
    <FieldDescription v-if="hasHint" :id="`${id}-hint`">
      <slot name="hint">{{ props.hint }}</slot>
    </FieldDescription>
    <FieldError v-if="props.error" :id="`${id}-error`" :errors="[props.error]" />
  </Field>
</template>
