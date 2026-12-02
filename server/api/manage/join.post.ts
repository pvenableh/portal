// POST /api/manage/join { t }: accept a partner invitation with the account it was sent to.
export default defineEventHandler(async (event) => {
  const ctx = await manageContext(event)
  const body = await readBody<{ t?: unknown }>(event).catch(() => null)
  return acceptJoin(ctx, body?.t)
})
