import { MANAGE_NAV } from '../utils/navigation'

/**
 * A /manage navigation entry's label, for guide text (`**${nav('/manage/profile')}**`), so a renamed entry can't leave a
 * guide wrong. Throws on an unknown path, so a guide naming a removed entry fails the tests.
 */
export function nav(to: string): string {
  const item = MANAGE_NAV.find((i) => i.to === to)
  if (!item) throw new Error(`No /manage navigation entry for ${to}`)
  return item.label
}

/** The same entry's label in the phone strip (its `short`, or the label when it has none). */
export function navShort(to: string): string {
  const item = MANAGE_NAV.find((i) => i.to === to)
  if (!item) throw new Error(`No /manage navigation entry for ${to}`)
  return item.short ?? item.label
}
