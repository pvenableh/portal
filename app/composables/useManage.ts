import type { ManageMe } from '#shared/types/manage'

/**
 * The /manage viewer: role, staff and admin flags and the partners they act for (GET /api/manage/me), kept in shared
 * state. The workspace middleware (middleware/workspace.global.ts) loads it before a /manage page renders, so the
 * header and toolbar, which render before the page, already know the role on the server. The chosen organization (for
 * people who act for more than one) is remembered in a cookie.
 *
 *   const { me, org, setOrg, refresh } = await useManage()
 */
export async function useManage() {
  const me = useManageMe()
  const chosen = useChosenOrg()
  const load = useLoadManageMe()
  if (!me.value) await load()

  const org = computed(() => me.value?.partners.find((p) => p.id === chosen.value) ?? me.value?.partners[0] ?? null)

  function setOrg(id: number) {
    chosen.value = id
  }

  return { me, org, setOrg, refresh: load }
}

/**
 * The organization a person who acts for several is working in: one shared value (the header, toolbar and pages all
 * read this one), remembered in a cookie for next time.
 */
export function useChosenOrg() {
  const cookie = useCookie<number | null>('portal-manage-org', {
    default: () => null,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
  })
  const state = useState<number | null>('manage-org', () => cookie.value ?? null)
  return computed({
    get: () => state.value,
    set: (id: number | null) => {
      state.value = id
      cookie.value = id
    },
  })
}

/** The viewer as last loaded (null signed out, or before the workspace loaded it). */
export const useManageMe = () => useState<ManageMe | null>('manage-me', () => null)

/** Returns a loader for the viewer. Call it in setup or middleware (it captures the request's cookies on the server). */
export function useLoadManageMe() {
  const me = useManageMe()
  const request = useRequestFetch()
  return async () => {
    me.value = await request<ManageMe>('/api/manage/me').catch(() => null)
    return me.value
  }
}

/** The message from a failed $fetch to /api/manage, and the field it belongs to. */
export function manageError(err: unknown, fallback = 'Something went wrong. Please try again.') {
  const e = err as {
    data?: { message?: string; statusMessage?: string; data?: { field?: string; reason?: string } }
    statusCode?: number
  }
  return {
    message: e?.data?.message || e?.data?.statusMessage || fallback,
    field: e?.data?.data?.field ?? null,
    /** 'imported': the event belongs to a connection's sync and is edited where it came from. */
    reason: e?.data?.data?.reason ?? null,
    status: e?.statusCode ?? null,
  }
}
