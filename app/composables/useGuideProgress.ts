import type { GettingStartedId, GuideSlug } from '#shared/guides'
import { guideReader } from '#shared/guides'
import {
  browserGuideStorage,
  clearGuideProgress,
  closeGuideProgress,
  emptyGuideProgress,
  guideRowForGuide,
  guideRowForPath,
  loadGuideProgress,
  markGuideRowOpened,
  recordGuideRowOpened,
  saveGuideProgress,
  type GuideProgress,
} from '~/utils/guideProgress'

/**
 * The Getting started card's progress on this device (utils/guideProgress.ts has the rules), for one person.
 * Read after mount, so the server and the first client render agree: until `ready`, render nothing that depends on it
 * (no flash of a card the person closed). `localStorage` missing or blocked: progress lives for the visit only.
 *
 *   const { ready, progress, markOpened, close, reset } = useGuideProgress(() => me.value?.id)
 */
export function useGuideProgress(userId: MaybeRefOrGetter<string | null | undefined>) {
  const ready = ref(false)
  const progress = ref<GuideProgress>(emptyGuideProgress())

  function read() {
    const id = toValue(userId)
    progress.value = id ? loadGuideProgress(browserGuideStorage(), id) : emptyGuideProgress()
  }
  function write(next: GuideProgress) {
    progress.value = next
    const id = toValue(userId)
    if (id) saveGuideProgress(browserGuideStorage(), id, next)
  }

  onMounted(() => {
    read()
    ready.value = true
  })
  watch(
    () => toValue(userId),
    () => ready.value && read(),
  )

  return {
    ready: readonly(ready),
    progress: readonly(progress),
    markOpened: (row: GettingStartedId) => write(markGuideRowOpened(progress.value, row)),
    close: () => write(closeGuideProgress(progress.value)),
    /** Forget everything for this person on this device (the styleguide's reset). */
    reset: () => {
      const id = toValue(userId)
      if (id) clearGuideProgress(browserGuideStorage(), id)
      progress.value = emptyGuideProgress()
    },
  }
}

/** Marks the "opened once" row a visited /manage path completes, for the signed-in person (plugins/guide-progress). */
export function recordGuideVisit(userId: string | null | undefined, path: string) {
  const row = guideRowForPath(path)
  if (userId && row) recordGuideRowOpened(browserGuideStorage(), userId, row)
}

/** Marks the row reading a guide completes (the help sheet), for the signed-in person. */
export function recordGuideRead(userId: string | null | undefined, slug: GuideSlug) {
  const row = guideRowForGuide(slug)
  if (userId && row) recordGuideRowOpened(browserGuideStorage(), userId, row)
}

/**
 * The signed-in person as a guide reader (shared/guides), from the same state useManage() reads, without awaiting it:
 * for components that sit on every /manage page (the help button, empty states). Signed out: a reader with no role.
 */
export function useGuideReader() {
  const me = useManageMe()
  const chosen = useChosenOrg()
  return computed(() => {
    const org = me.value?.partners.find((p) => p.id === chosen.value) ?? me.value?.partners[0] ?? null
    return guideReader(me.value, org)
  })
}
