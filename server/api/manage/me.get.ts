import type { ManageMe } from '#shared/types/manage'

// Who is using /manage: their portal role and the partners they act for (names and logos are public data).
export default defineEventHandler(async (event): Promise<ManageMe> => {
  const ctx = await manageContext(event)
  const session = await getUserSession(event)
  const links = await serverRows<{
    partner: { id: number; partner: string; logo: string | null } | null
    role: 'owner' | 'editor'
  }>('partner_members', {
    fields: ['role', { partner: ['id', 'partner', 'logo'] }],
    filter: { user: { _eq: ctx.me }, status: { _eq: 'active' } },
    limit: -1,
  })
  const scope = new Set(partnerScope(ctx.actor))
  return {
    id: ctx.me,
    firstName: session.user?.first_name ?? null,
    role: ctx.role,
    staff: ctx.staff,
    admin: ctx.admin,
    partners: links
      .filter((l) => l.partner && scope.has(Number(l.partner.id)))
      .map((l) => ({
        id: Number(l.partner!.id),
        name: l.partner!.partner,
        role: l.role,
        logo: l.partner!.logo ?? null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }
})
