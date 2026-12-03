import { timingSafeEqual } from 'node:crypto'

// Who may run the scheduled sync (/api/integrations/sync). The Vercel Schedule (a `path` target in vercel.json) sends
// `Authorization: Bearer <CRON_SECRET>`; anything else (a manual run, another scheduler) may send the same secret as
// `x-integrations-secret`. The secret is INTEGRATIONS_SYNC_SECRET, or CRON_SECRET when that isn't set: set both to the
// same value on Vercel (docs/cutover-checklist.md). Pure, so the rules are tested without Nitro.

function same(given: string, expected: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** The secret the route expects, or null when none is set (then the route doesn't exist). */
export function syncSecret(env: Record<string, string | undefined> = process.env): string | null {
  return (env.INTEGRATIONS_SYNC_SECRET || env.CRON_SECRET || '').trim() || null
}

/** Whether the request carries the secret. Either header may hold it; both are tried. */
export function syncAuthorized(
  headers: { authorization?: string | null; 'x-integrations-secret'?: string | null },
  expected: string | null,
): boolean {
  if (!expected) return false
  const bearer = headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  const custom = headers['x-integrations-secret']?.trim()
  return [bearer, custom].some((given) => !!given && same(given, expected))
}
