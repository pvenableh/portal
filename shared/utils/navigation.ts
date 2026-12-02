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

/** The /manage workspace. `staff` items show for portal moderators and admins only (the routes check it too). */
export interface ManageNavItem {
  to: string
  label: string
  icon: string
  staff?: boolean
}
export const MANAGE_NAV: ManageNavItem[] = [
  { to: '/manage', label: 'Overview', icon: 'layout-dashboard' },
  { to: '/manage/new', label: 'Submit', icon: 'square-pen' },
  { to: '/manage/profile', label: 'Profile', icon: 'user-round' },
  { to: '/manage/review', label: 'Review', icon: 'clipboard-check', staff: true },
  { to: '/manage/people', label: 'People', icon: 'users', staff: true },
]
