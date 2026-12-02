import type { PeopleResponse } from '#shared/types/manage'

// GET /api/manage/people: every active or pending partner link, and the partners to choose from (staff only).
export default defineEventHandler(async (event): Promise<PeopleResponse> => listPeople(await manageContext(event)))
