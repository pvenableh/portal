import type { ReviewQueueItem } from '#shared/types/manage'

/**
 * Staff's review queue, oldest first (GET /api/manage/review). One fetch under the key `manage-queue-count`, shared with
 * ManageNav's badge (same key and options there), the overview and the review pages. Not fetched for non-staff.
 * After a review decision: `refreshNuxtData('manage-queue-count')`.
 *
 *   const { data: queue } = await useManageQueue()
 */
export function useManageQueue() {
  const me = useManageMe()
  return useFetch<ReviewQueueItem[]>('/api/manage/review', {
    key: 'manage-queue-count',
    default: () => [],
    immediate: !!me.value?.staff,
  })
}
