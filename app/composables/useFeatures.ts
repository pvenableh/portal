import type { FeatureFlags } from '#shared/utils/navigation'

/** Feature switches from runtimeConfig.public.features (see nuxt.config.ts). */
export function useFeatures(): FeatureFlags {
  return (useRuntimeConfig().public.features ?? {}) as FeatureFlags
}

/** The navigation as the current switches allow it. */
export function useNav() {
  const flags = useFeatures()
  return {
    flags,
    header: headerItems(flags),
    toolbar: toolbarItems(flags),
    more: moreItems(flags),
    all: visibleNav(flags),
  }
}
