import { z } from 'zod'
import { MANAGE_KINDS } from '#shared/utils/manage'
import type { ManageListItem } from '#shared/types/manage'

const query = z.object({
  kind: z.enum(MANAGE_KINDS).optional(),
  partner: z.coerce.number().int().positive().optional(),
})

// GET /api/manage/items: the viewer's own submissions; ?partner=<id> lists that partner's items instead (they must act
// for it); ?kind= narrows to one kind.
export default defineEventHandler(async (event): Promise<ManageListItem[]> => {
  const ctx = await manageContext(event)
  const parsed = query.safeParse(getQuery(event))
  if (!parsed.success) badInput(parsed.error)
  const kinds = parsed.data.kind ? [parsed.data.kind] : [...MANAGE_KINDS]
  return listManageItems(ctx, kinds, parsed.data.partner ?? null)
})
