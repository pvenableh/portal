import type { GuideReader } from '#shared/guides'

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
