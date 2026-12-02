/**
 * GET /api/partners: every published partner with the ids of the services it offers, for the finder at /partners. The
 * finder filters this list in the browser, so one cached response serves every combination of choices. Public fields
 * only (no owner, no member data).
 */
import type { PartnerListItem } from '#shared/home'
import { toListItem } from '../../utils/partnerFinder'

export default defineCachedEventHandler(async (): Promise<PartnerListItem[]> => {
  try {
    const data = await getServiceData()
    return data.partners.map(toListItem)
  } catch (error) {
    console.error('[partners] read failed', (error as Error)?.message)
    throw createError({ statusCode: 502, statusMessage: 'The content service did not answer' })
  }
}, readCache)
