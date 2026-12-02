import type { PeopleLinkResult } from '#shared/types/manage'

// POST /api/manage/people/link { email, partner, role }: link an existing account, or invite an email (staff only).
export default defineEventHandler(async (event): Promise<PeopleLinkResult> => {
  const ctx = await manageContext(event)
  return linkPerson(ctx, await readBody(event).catch(() => null))
})
