import type { GuideReader, GuideSlug } from '#shared/guides'
import { GUIDES, isStub } from '#shared/guides'

/** The readers the styleguide's Help mocks switch between (pages/styleguide-frame/help*.vue). */
export const GUIDE_LAB_READERS: { value: string; label: string; who: GuideReader }[] = [
  { value: 'member', label: 'Member', who: {} },
  { value: 'editor', label: 'Editor', who: { org: 1, orgRole: 'editor' } },
  { value: 'owner', label: 'Owner', who: { org: 1, orgRole: 'owner' } },
  { value: 'staff', label: 'Staff', who: { staff: true } },
  { value: 'admin', label: 'Admin', who: { staff: true, admin: true } },
]

export const guideLabReader = (value: string) =>
  (GUIDE_LAB_READERS.find((r) => r.value === value) ?? GUIDE_LAB_READERS[0]!).who

/**
 * The help button on a styleguide mock page: the guide for the page it stands for, read as `as` (staff by default, so
 * every guide is in reach), opening the mock guide page. A stub falls back to `welcome` until it is written, so the
 * button and its sheet can be seen before the guides are.
 */
export function guideLabHelp(slug: GuideSlug, as = 'staff') {
  const wanted = GUIDES.find((g) => g.slug === slug)
  const g = wanted && !isStub(wanted) ? wanted : GUIDES.find((x) => x.slug === 'welcome')!
  return { guide: g, who: guideLabReader(as), href: `/styleguide-frame/help-guide?slug=${g.slug}&as=${as}` }
}
