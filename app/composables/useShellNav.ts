import type { NavItem } from '#shared/utils/navigation'

/**
 * What the shell's header and phone toolbar show: the site sections, or, inside /manage, the workspace entries for
 * this person (manageNav). Both come back in the NavItem shape, so the header and toolbar render either one.
 *
 *   const shell = useShellNav()
 *   shell.value.header, shell.value.toolbar, shell.value.more, shell.value.isActive(to)
 */
export function useShellNav() {
  const route = useRoute()
  const site = useNav()
  const me = useManageMe()
  const chosen = useChosenOrg()

  return computed(() => {
    if (!isWorkspacePath(route.path)) {
      return {
        workspace: false,
        header: site.header,
        toolbar: site.toolbar,
        more: site.more,
        isActive: (to: string) => isActivePath(to, route.path),
      }
    }
    const org = me.value?.partners.find((p) => p.id === chosen.value) ?? me.value?.partners[0] ?? null
    // Someone who acts for several organizations sees which one they're in (the full name from xl, where it fits).
    const several = (me.value?.partners.length ?? 0) > 1
    const items: NavItem[] = manageNav({ staff: me.value?.staff, admin: me.value?.admin, org: org?.id }).map((i) =>
      i.to.startsWith('/manage/partner/') && several && org
        ? { to: i.to, label: org.name, short: i.label, icon: i.icon, description: 'Your current organization' }
        : { to: i.to, label: i.label, icon: i.icon, description: i.description },
    )
    return {
      workspace: true,
      header: items,
      toolbar: items.slice(0, MANAGE_TOOLBAR_SIZE),
      more: [
        ...items.slice(MANAGE_TOOLBAR_SIZE),
        { to: '/', label: 'Back to SO-TIER', icon: 'arrow-left', description: 'The public site' },
      ],
      isActive: (to: string) => isManageActive(to, route.path),
    }
  })
}
