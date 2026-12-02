/** `v-haptic` (light tap), `v-haptic="'selection'"`: fires a vibration pattern on pointerdown. No-op where unsupported. */
import type { HapticPattern } from '~/composables/useHaptic'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive<HTMLElement, HapticPattern | undefined>('haptic', {
    mounted(el, binding) {
      const handler = () => useHaptic().fire(binding.value ?? 'light')
      el.addEventListener('pointerdown', handler, { passive: true })
      ;(el as any).__haptic = handler
    },
    updated(el, binding) {
      el.removeEventListener('pointerdown', (el as any).__haptic)
      const handler = () => useHaptic().fire(binding.value ?? 'light')
      el.addEventListener('pointerdown', handler, { passive: true })
      ;(el as any).__haptic = handler
    },
    unmounted(el) {
      el.removeEventListener('pointerdown', (el as any).__haptic)
    },
    getSSRProps: () => ({}),
  })
})
