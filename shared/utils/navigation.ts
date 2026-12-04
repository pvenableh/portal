/**
 * The portal's navigation, in one place. The desktop header, the phone toolbar, the More sheet, the footer and the
 * page-slide direction (`navRank`) all read from here. Add a section by adding a row; order is the order shown.
 *
 * `flag` hides an item until a feature switch is on (runtimeConfig.public.features, env NUXT_PUBLIC_FEATURES_<NAME>).
 * `toolbar` puts it on the phone toolbar (at most four; everything else goes to the More sheet).
 */
export type FeatureFlag = 'rebuilding' | 'search' | 'accounts'
export type FeatureFlags = Partial<Record<FeatureFlag, boolean>>

export interface NavItem {
  to: string
  label: string
  /** Shorter label for the phone toolbar and the header nav below xl (the full label shows from 1280px). */
  short?: string
  /** A lucide icon name, without the `lucide:` prefix. */
  icon: string
  description: string
  toolbar?: boolean
  flag?: FeatureFlag
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: 'house', description: 'Start here', toolbar: true },
  {
    to: '/discover-southern-tier',
    label: 'Discover',
    icon: 'map',
    description: 'Explore the eight counties',
    toolbar: true,
  },
  {
    to: '/rebuilding-so-tier',
    label: 'Rebuilding So-Tier',
    short: 'Rebuilding',
    icon: 'hammer',
    description: 'Housing, infrastructure and the stories behind them',
    flag: 'rebuilding',
  },
  {
    to: '/partners',
    label: 'Partners',
    icon: 'handshake',
    description: 'Find the right organization to help',
    toolbar: true,
  },
  { to: '/industries', label: 'Industry', icon: 'chart-column', description: 'The region’s industries in numbers' },
  {
    to: '/public-investments',
    label: 'Public Investments',
    short: 'Investments',
    icon: 'landmark',
    description: 'Projects funded across the region',
  },
  {
    to: '/development-opportunities',
    label: 'Development Opportunities',
    short: 'Opportunities',
    icon: 'building-2',
    description: 'Sites and properties ready for development',
  },
  { to: '/events', label: 'Events', icon: 'calendar-days', description: 'What is coming up', toolbar: true },
  {
    to: '/news-stories',
    label: 'News/Stories',
    short: 'News',
    icon: 'newspaper',
    description: 'Announcements and stories',
  },
]

/** Items that are switched on, in order. `/` is excluded from the desktop header by `headerItems`. */
export function visibleNav(flags: FeatureFlags = {}): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.flag || flags[item.flag] === true)
}

/** Desktop header: everything except Home (the logo is Home). */
export function headerItems(flags: FeatureFlags = {}): NavItem[] {
  return visibleNav(flags).filter((item) => item.to !== '/')
}

/** The phone toolbar's tabs. */
export function toolbarItems(flags: FeatureFlags = {}): NavItem[] {
  return visibleNav(flags).filter((item) => item.toolbar)
}

/** What the More sheet lists: the items the toolbar does not show. */
export function moreItems(flags: FeatureFlags = {}): NavItem[] {
  return visibleNav(flags).filter((item) => !item.toolbar)
}

/** Whether a nav item is the current section for a path (`/` only matches exactly). */
export function isActivePath(itemTo: string, path: string): boolean {
  if (itemTo === '/') return path === '/'
  return path === itemTo || path.startsWith(`${itemTo}/`)
}

/** A path's place in the navigation order, for the page-slide direction. Null for pages outside the navigation. */
export function navRank(path: string): number | null {
  const index = NAV_ITEMS.findIndex((item) => isActivePath(item.to, path))
  return index === -1 ? null : index
}

/**
 * The /manage workspace's own navigation (ManageNav: a left rail from lg, a strip of pills below). The site's header and
 * phone toolbar never change inside /manage; these are a second level that belongs to the page. `staff` items show for
 * portal moderators and admins, `admin` items for admins only (the routes check it too). "Organization" entries are
 * added for people who act for a partner. `group` is the rail's heading; `badge` names a count ManageNav shows beside
 * the entry. Order = display order = page-slide order (manageRank).
 */
export type ManageNavGroup = 'Work' | 'Organization' | 'Staff' | 'You'
export const MANAGE_NAV_GROUPS: ManageNavGroup[] = ['Work', 'Organization', 'Staff', 'You']

export type ManageNavBadge = 'review'

export interface ManageNavItem {
  to: string
  label: string
  /** The label in the phone strip, which has no group headings (defaults to `label`). */
  short?: string
  icon: string
  description: string
  group: ManageNavGroup
  badge?: ManageNavBadge
  staff?: boolean
  admin?: boolean
}

export const MANAGE_NAV: ManageNavItem[] = [
  { to: '/manage', label: 'Overview', icon: 'layout-dashboard', description: 'Your workspace', group: 'Work' },
  {
    to: '/manage/new',
    label: 'Submit',
    icon: 'square-pen',
    description: 'Share an event, listing or podcast',
    group: 'Work',
  },
  {
    to: '/manage/partner',
    label: 'Page',
    short: 'Organization',
    icon: 'building-2',
    description: 'Your organization’s page',
    group: 'Organization',
  },
  {
    // Opens the chosen organization's connections (`/manage/partner/<id>/integrations`). Editors see their status.
    to: '/manage/partner/integrations',
    label: 'Integrations',
    icon: 'plug',
    description: 'Calendars your events come from',
    group: 'Organization',
  },
  {
    to: '/manage/review',
    label: 'Review',
    icon: 'clipboard-check',
    description: 'Approve or return',
    group: 'Staff',
    badge: 'review',
    staff: true,
  },
  {
    to: '/manage/people',
    label: 'People',
    icon: 'users',
    description: 'Link people to partners',
    group: 'Staff',
    staff: true,
  },
  {
    to: '/manage/activity',
    label: 'Activity',
    icon: 'activity',
    description: 'Everything that happened',
    group: 'Staff',
    admin: true,
  },
  { to: '/manage/profile', label: 'Profile', icon: 'user-round', description: 'Your name and photo', group: 'You' },
  { to: '/manage/help', label: 'Help', icon: 'life-buoy', description: 'How Manage works', group: 'You' },
]

/** The workspace entries one person sees. `org` is the partner id their Organization entries open. */
export function manageNav(who: { staff?: boolean; admin?: boolean; org?: number | null }): ManageNavItem[] {
  return MANAGE_NAV.flatMap((item) => {
    if (item.staff && !who.staff) return []
    if (item.admin && !who.admin) return []
    if (item.to === '/manage/partner') return who.org ? [{ ...item, to: `/manage/partner/${who.org}` }] : []
    if (item.to === '/manage/partner/integrations') {
      return who.org ? [{ ...item, to: `/manage/partner/${who.org}/integrations` }] : []
    }
    return [item]
  })
}

/** Entries split by group, in MANAGE_NAV_GROUPS order, empty groups left out (the rail's sections). */
export function manageNavGroups(items: ManageNavItem[]): { group: ManageNavGroup; items: ManageNavItem[] }[] {
  return MANAGE_NAV_GROUPS.map((group) => ({ group, items: items.filter((i) => i.group === group) })).filter(
    (g) => g.items.length > 0,
  )
}

export const isWorkspacePath = (path: string) => path === '/manage' || path.startsWith('/manage/')

const PARTNER_INTEGRATIONS = /^\/manage\/partner\/[^/]+\/integrations\/?$/

/**
 * Whether a workspace entry is the current one (`/manage` only matches exactly; any organization's page as one, and
 * any organization's integrations as one).
 */
export function isManageActive(itemTo: string, path: string): boolean {
  if (itemTo === '/manage') return path === '/manage' || path === '/manage/'
  if (itemTo.startsWith('/manage/partner')) {
    const integrations = PARTNER_INTEGRATIONS.test(path)
    return itemTo.endsWith('/integrations') ? integrations : path.startsWith('/manage/partner/') && !integrations
  }
  return isActivePath(itemTo, path)
}

/** A workspace path's place in MANAGE_NAV, for the page-slide direction. Null outside the workspace's entries. */
export function manageRank(path: string): number | null {
  if (!isWorkspacePath(path)) return null
  const index = MANAGE_NAV.findIndex((item) => isManageActive(item.to, path))
  return index === -1 ? null : index
}
