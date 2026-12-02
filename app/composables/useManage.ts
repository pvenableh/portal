import type { ManageMe } from '#shared/types/manage'

/**
 * The /manage viewer: role, staff flag and the partners they act for (GET /api/manage/me), shared by key across the
 * layout and pages. The chosen organization (for people who act for more than one) is remembered in a cookie.
 *
 *   const { me, org, setOrg, refresh } = await useManage()
 */
export async function useManage() {
  const request = useFetch<ManageMe>('/api/manage/me', { key: 'manage-me', dedupe: 'defer' })
  const chosen = useCookie<number | null>('portal-manage-org', {
    default: () => null,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
  })
  await request

  const me = computed(() => request.data.value ?? null)
  const org = computed(() => me.value?.partners.find((p) => p.id === chosen.value) ?? me.value?.partners[0] ?? null)

  function setOrg(id: number) {
    chosen.value = id
  }

  return { me, org, setOrg, refresh: request.refresh, error: request.error }
}

/** The message from a failed $fetch to /api/manage, and the field it belongs to. */
export function manageError(err: unknown, fallback = 'Something went wrong. Please try again.') {
  const e = err as {
    data?: { message?: string; statusMessage?: string; data?: { field?: string } }
    statusCode?: number
  }
  return {
    message: e?.data?.message || e?.data?.statusMessage || fallback,
    field: e?.data?.data?.field ?? null,
    status: e?.statusCode ?? null,
  }
}
