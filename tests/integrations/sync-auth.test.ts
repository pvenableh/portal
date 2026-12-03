import { describe, expect, it } from 'vitest'
import { syncAuthorized, syncSecret } from '../../server/utils/integrations/syncAuth'

const SECRET = 'a-long-random-sync-secret-1234'

describe('who may run the scheduled sync', () => {
  it('has no secret, so no route, when neither variable is set', () => {
    expect(syncSecret({})).toBeNull()
    expect(syncSecret({ INTEGRATIONS_SYNC_SECRET: '  ' })).toBeNull()
    expect(syncAuthorized({ authorization: 'Bearer anything' }, null)).toBe(false)
  })

  it('reads INTEGRATIONS_SYNC_SECRET first, CRON_SECRET otherwise', () => {
    expect(syncSecret({ INTEGRATIONS_SYNC_SECRET: SECRET, CRON_SECRET: 'other' })).toBe(SECRET)
    expect(syncSecret({ CRON_SECRET: SECRET })).toBe(SECRET)
  })

  it('accepts the Vercel Schedule’s Bearer header and the custom header', () => {
    expect(syncAuthorized({ authorization: `Bearer ${SECRET}` }, SECRET)).toBe(true)
    expect(syncAuthorized({ 'x-integrations-secret': SECRET }, SECRET)).toBe(true)
    // A wrong Bearer doesn't hide a right custom header, and the reverse.
    expect(syncAuthorized({ authorization: 'Bearer nope', 'x-integrations-secret': SECRET }, SECRET)).toBe(true)
  })

  it('refuses no header, a wrong or partial secret, and a non-Bearer scheme', () => {
    expect(syncAuthorized({}, SECRET)).toBe(false)
    expect(syncAuthorized({ authorization: `Bearer ${SECRET}x` }, SECRET)).toBe(false)
    expect(syncAuthorized({ authorization: `Bearer ${SECRET.slice(0, 10)}` }, SECRET)).toBe(false)
    expect(syncAuthorized({ authorization: SECRET }, SECRET)).toBe(false)
    expect(syncAuthorized({ authorization: `Basic ${SECRET}` }, SECRET)).toBe(false)
  })
})
