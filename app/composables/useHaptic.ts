// Small physical confirmations for actions that already happened (ported from HOA Connect).
// iOS Safari has no Vibration API, so this is a no-op there: the visual press state (.ios-press) is the real feedback,
// haptics are a bonus where the platform allows them. Never make a haptic the only signal that something worked.
const PATTERNS = {
  light: 10,
  medium: 25,
  heavy: 50,
  detent: 6,
  success: [10, 30, 10],
  warning: [20, 40, 20],
  error: [40, 30, 40, 30, 40],
} as const

export type HapticPattern = keyof typeof PATTERNS

export function useHaptic() {
  function allowed() {
    if (!import.meta.client || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false
    // People who asked for less motion get less buzzing too.
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  }

  function fire(pattern: HapticPattern = 'light') {
    if (!allowed()) return
    try {
      navigator.vibrate(PATTERNS[pattern] as number | number[])
    } catch {
      // A vibrate() that throws must never take an interaction down with it.
    }
  }

  return {
    fire,
    tap: () => fire('light'),
    selection: () => fire('medium'),
    detentSnap: () => fire('detent'),
    success: () => fire('success'),
    error: () => fire('error'),
  }
}
