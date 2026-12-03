import type { ComputedRef, InjectionKey } from 'vue'

/** What an AppField hands to the control inside it. */
export interface AppFieldContext {
  id: ComputedRef<string>
  describedby: ComputedRef<string | undefined>
  invalid: ComputedRef<boolean>
}

export const APP_FIELD: InjectionKey<AppFieldContext> = Symbol('app-field')

/**
 * For the App field controls (AppInput, AppSelect, AppTextarea, AppCheckbox, AppSwitch): the `id`, `aria-describedby`
 * and `aria-invalid` to put on the native element. An attribute set on the control itself wins over the surrounding
 * AppField; outside an AppField only the control's own attributes apply.
 */
export function useAppField() {
  const attrs = useAttrs()
  const field = inject(APP_FIELD, null)
  return computed(() => ({
    id: (attrs.id as string | undefined) ?? field?.id.value,
    'aria-describedby': (attrs['aria-describedby'] as string | undefined) ?? field?.describedby.value,
    'aria-invalid':
      (attrs['aria-invalid'] as boolean | 'true' | 'false' | undefined) ?? (field?.invalid.value || undefined),
  }))
}
