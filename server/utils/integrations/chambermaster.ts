import { z } from 'zod'
import { FeedError, fetchFeed } from './feed'
import { finishEvents, type RawEvent } from './normalise'
import { testWithFetch, type IntegrationProvider, type ProviderDeps } from './types'

// ChamberMaster / GrowthZone: an association's public events, read with the association's API key (sent as X-ApiKey to
// ChamberMaster's own host and nowhere else). Only events ChamberMaster marks approved (Status 2) are taken.

const HOST = 'https://secure2.chambermaster.com'

export interface ChamberMasterConfig {
  association: number
}

interface ChamberMasterEvent {
  Id?: number | string
  Status?: number
  EventName?: string
  Description?: string
  StartTime?: string
  EndTime?: string
  Contact?: string
  ContactEmail?: string
  LinkUrl?: string
  EventRegistrationURL?: string
  EventLocation?: string
  Admission?: string
}

/** "2027-03-14T18:30:00" (the association's own clock, no zone) → date and time. */
function split(stamp: unknown): { date: string; time: string | null } | null {
  if (typeof stamp !== 'string') return null
  const m = stamp.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::(\d{2}))?)?/)
  if (!m) return null
  return { date: m[1]!, time: m[2] ? `${m[2]}:${m[3] ?? '00'}` : null }
}

export function chamberMasterEvents(items: unknown): RawEvent[] {
  if (!Array.isArray(items)) throw new FeedError('parse', 'ChamberMaster didn’t return a list of events.')
  const out: RawEvent[] = []
  for (const item of items as ChamberMasterEvent[]) {
    if (!item || typeof item !== 'object' || item.Status !== 2) continue
    const start = split(item.StartTime)
    if (!start) continue
    const end = split(item.EndTime)
    out.push({
      foreignKey: item.Id,
      title: item.EventName,
      date: start.date,
      time: start.time,
      endDate: end?.date ?? null,
      endTime: end?.time ?? null,
      description: item.Description,
      location: item.EventLocation,
      admission: item.Admission,
      link: item.LinkUrl,
      registrationUrl: item.EventRegistrationURL,
      contact: item.Contact,
      contactEmail: item.ContactEmail,
    })
  }
  return out
}

async function fetchEvents(config: ChamberMasterConfig, secret: string | null, deps: ProviderDeps = {}) {
  if (!secret) throw new FeedError('auth', 'Add the association’s API key.')
  const { text } = await fetchFeed(
    `${HOST}/api/associations(${config.association})/events/details?$orderby=StartTime`,
    { headers: { 'X-ApiKey': secret }, accept: 'application/json' },
    deps.feed,
  )
  let items: unknown
  try {
    items = JSON.parse(text)
  } catch {
    throw new FeedError('parse', 'ChamberMaster didn’t return a list of events.')
  }
  return finishEvents(chamberMasterEvents(items), deps.now)
}

export const chambermasterProvider: IntegrationProvider<ChamberMasterConfig> = {
  id: 'chambermaster',
  name: 'ChamberMaster / GrowthZone',
  description: 'Imports the events your association publishes in ChamberMaster or GrowthZone.',
  needsSecret: true,
  fields: [
    {
      key: 'association',
      label: 'Association ID',
      kind: 'number',
      required: true,
      hint: 'The number ChamberMaster gave your association.',
      placeholder: '1234',
    },
    {
      key: 'secret',
      label: 'API key',
      kind: 'secret',
      required: true,
      hint: 'Stored encrypted. It is never shown again; only its last four characters.',
    },
  ],
  config: z.object({
    association: z.coerce
      .number('Enter the association ID as a number.')
      .int('Enter the association ID as a number.')
      .positive('Enter the association ID as a number.')
      .max(99_999_999, 'That association ID is too long.'),
  }),
  sourceKey: (config) => `chambermaster:${config.association}`,
  fetchEvents,
  test: (config, secret, deps) => testWithFetch(() => fetchEvents(config, secret, deps)),
}
