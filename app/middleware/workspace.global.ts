/**
 * Loads the /manage viewer (useManage) before a workspace page renders, so the header and phone toolbar, which render
 * before the page, show the right entries (Review, People, Activity) on the server and on the first paint. Signed out,
 * the st8-auth middleware has already sent the visitor to sign in; this one then has nothing to load.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!isWorkspacePath(to.path)) return
  const me = useManageMe()
  if (me.value) return
  if (!useUserSession().loggedIn.value) return
  await useLoadManageMe()()
})
