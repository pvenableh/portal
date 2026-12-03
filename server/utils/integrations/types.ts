import type { ZodType } from 'zod'
import type {
  IntegrationField,
  IntegrationProviderId,
  IntegrationTestResult,
} from '#shared/types/integrations'
import { INTEGRATION_LIMITS } from '#shared/utils/integrations'
import { FeedError, type FeedDeps } from './feed'

/**
 * The one shape every provider returns: an upcoming event in the region's own clock (America/New_York), text fields
 * capped, links checked. `description` is still as the other platform sent it (HTML or plain text); the sync cleans it
 * with manageHtml before it is stored.
 */
export interface IntegrationEvent {
  /** The other platform's id for this event (one per occurrence of a repeating event). `events.foreign_key`. */
  foreignKey: string
  title: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM:SS, or null for an all-day event. */
  time: string | null
  /** YYYY-MM-DDTHH:MM:SS */
  start: string
  end: string | null
  description: string | null
  location: string | null
  admission: string | null
  link: string | null
  registrationUrl: string | null
  contact: string | null
  contactEmail: string | null
}

export interface IntegrationFetch {
  events: IntegrationEvent[]
  /** The feed held more than the per-run cap: what is missing here is not "gone upstream". */
  truncated: boolean
}

export interface ProviderDeps {
  feed?: Partial<FeedDeps>
  now?: Date
}

/** One adapter per platform (docs/manage-upgrade-plan.md §8, "Providers"). */
export interface IntegrationProvider<C = Record<string, string | number>> {
  id: IntegrationProviderId
  name: string
  description: string
  /** What the form asks for. */
  fields: IntegrationField[]
  needsSecret: boolean
  /** Validates what the form sent and returns exactly what is stored in `config`. */
  config: ZodType<C>
  /** Two connections with the same key read the same feed. */
  sourceKey(config: C): string
  test(config: C, secret: string | null, deps?: ProviderDeps): Promise<IntegrationTestResult>
  fetchEvents(config: C, secret: string | null, deps?: ProviderDeps): Promise<IntegrationFetch>
}

/** `test` for any provider: fetch once, say how many upcoming events there are, never throw. */
export async function testWithFetch(
  fetchEvents: () => Promise<IntegrationFetch>,
): Promise<IntegrationTestResult> {
  try {
    const { events } = await fetchEvents()
    return {
      ok: true,
      count: events.length,
      sample: events.slice(0, 3).map((e) => ({ title: e.title, date: e.date })),
      message: null,
    }
  } catch (err) {
    return { ok: false, count: 0, sample: [], message: feedMessage(err) }
  }
}

/** Words for the person. Only our own fixed messages pass; anything else could quote an address or a key. */
export function feedMessage(err: unknown): string {
  return err instanceof FeedError ? err.message : 'The feed couldn’t be read.'
}

export const EVENT_CAP = INTEGRATION_LIMITS.events
