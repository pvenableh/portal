/**
 * Partner integrations: the names and input rules shared by the server routes and (later) the forms. Pure: no Nuxt, no
 * Directus. The design is docs/manage-upgrade-plan.md §8.
 */
import { z } from 'zod'
import type { IntegrationProviderId, IntegrationStatus } from '#shared/types/integrations'

export const INTEGRATION_PROVIDER_IDS = ['chambermaster', 'ical'] as const satisfies readonly IntegrationProviderId[]
export const INTEGRATION_STATUSES = ['active', 'paused', 'error'] as const satisfies readonly IntegrationStatus[]

export const INTEGRATION_LIMITS = {
  label: 80,
  secret: 500,
  url: 500,
  /** Connections one organization may have. */
  perPartner: 10,
  /** Events taken from one feed in one run. */
  events: 500,
  /** Failures in a row before a connection stops syncing (`status: error`). */
  failures: 3,
} as const

const label = z
  .union([z.string(), z.null()])
  .optional()
  .transform((s) => (typeof s === 'string' ? s.trim() || null : s))
  .pipe(
    z
      .string()
      .max(INTEGRATION_LIMITS.label, `Keep it under ${INTEGRATION_LIMITS.label} characters.`)
      .nullable()
      .optional(),
  )

const secret = z
  .string()
  .transform((s) => s.trim())
  .pipe(z.string().min(1, 'Add the key.').max(INTEGRATION_LIMITS.secret, 'That key is too long.'))

/** Each provider checks its own `config`; here it only has to be a small flat object. */
const config = z.record(z.string().max(40), z.union([z.string().max(INTEGRATION_LIMITS.url), z.number()]))

/** POST …/integrations and POST …/integrations/test (a connection that isn't saved yet). */
export const integrationCreateInput = z.object({
  provider: z.enum(INTEGRATION_PROVIDER_IDS, 'Choose what to connect.'),
  label,
  config,
  secret: secret.optional(),
})

/** PATCH …/integrations/<id>: pause or resume, rename, change the settings, replace the key. */
export const integrationUpdateInput = z
  .object({
    label,
    status: z.enum(['active', 'paused'], 'Use active or paused.').optional(),
    config: config.optional(),
    secret: secret.optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: 'Nothing to change.', path: ['status'] })

export const INTEGRATION_STATUS_LABEL: Record<IntegrationStatus, string> = {
  active: 'Connected',
  paused: 'Paused',
  error: 'Needs attention',
}
