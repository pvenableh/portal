import { createDirectus, readItems, rest, staticToken } from '@directus/sdk'
import { PROMOTION_FIELDS, type PromotionRow } from './promotions'
import { serverToken } from './searchData'

let warned = false

/**
 * Published featured spots, as the Portal Server account (the public role cannot read `promotions`). Read only: GET,
 * a fixed query, nothing from the browser. Dates are filtered later, per request, so a cached copy never outlives an
 * end date by more than a day's boundary. Without a token: an empty list and one warning, and Discover simply shows
 * the call to action.
 */
export async function fetchPublishedPromotions(): Promise<PromotionRow[]> {
  const token = serverToken()
  if (!token) {
    if (!warned) {
      warned = true
      console.warn('[promotions] DIRECTUS_SERVER_TOKEN is not set: featured spots are skipped')
    }
    return []
  }
  try {
    const client = createDirectus(useRuntimeConfig().public.directusUrl as string)
      .with(staticToken(token))
      .with(rest())
    const rows = await client.request(
      readItems(
        'promotions' as never,
        {
          fields: [...PROMOTION_FIELDS],
          filter: { status: { _eq: 'published' } },
          limit: 200,
        } as never,
      ),
    )
    return rows as unknown as PromotionRow[]
  } catch (error) {
    console.error('directus: reading promotions failed', error)
    return []
  }
}
