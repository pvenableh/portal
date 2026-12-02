// POST /api/manage/people/unlink { id }: set a partner link to removed (staff only). Nothing is deleted.
export default defineEventHandler(async (event) => {
  const ctx = await manageContext(event)
  return unlinkPerson(ctx, await readBody(event).catch(() => null))
})
