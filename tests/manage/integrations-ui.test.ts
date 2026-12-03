import { describe, expect, it } from 'vitest'
import type { IntegrationProviderInfo, ManageIntegration } from '../../shared/types/integrations'
import type { ReviewQueueItem } from '../../shared/types/manage'
import { filterQueue, importedMark, queueQuery, sourceChips } from '../../app/utils/manageLists'
import {
  ago,
  connectBody,
  keyHint,
  removedLine,
  statusNote,
  syncLine,
  syncResultLine,
  testLine,
} from '../../app/utils/manageIntegrations'

const NOW = new Date('2026-12-03T18:00:00Z')

const chamber: IntegrationProviderInfo = {
  id: 'chambermaster',
  name: 'ChamberMaster / GrowthZone',
  description: '',
  needsSecret: true,
  fields: [
    { key: 'association', label: 'Association ID', kind: 'number', required: true },
    { key: 'secret', label: 'API key', kind: 'secret', required: true },
  ],
}
const ical: IntegrationProviderInfo = {
  id: 'ical',
  name: 'Calendar feed (iCal)',
  description: '',
  needsSecret: false,
  fields: [{ key: 'url', label: 'Calendar address', kind: 'url', required: true }],
}

const item = (over: Partial<ManageIntegration> = {}): ManageIntegration => ({
  id: 'c1',
  provider: 'ical',
  providerName: 'Calendar feed (iCal)',
  label: null,
  status: 'active',
  lastSyncAt: null,
  lastSyncCount: null,
  lastError: null,
  ...over,
})

describe('connection words', () => {
  it('says when it last synced and how many events', () => {
    expect(syncLine(item(), NOW)).toBe('Not synced yet')
    expect(syncLine(item({ lastSyncAt: '2026-12-03T15:00:00Z', lastSyncCount: 1 }), NOW)).toBe(
      'Synced 3 hours ago · 1 event',
    )
    expect(ago('2026-12-03T17:59:30Z', NOW)).toBe('just now')
    expect(ago('2026-12-02T10:00:00Z', NOW)).toBe('yesterday')
  })

  it('explains paused and error in words, and a failed run that is still syncing', () => {
    expect(statusNote(item())).toBeNull()
    expect(statusNote(item({ status: 'paused' }))).toMatch(/^Paused/)
    expect(statusNote(item({ status: 'error', lastError: 'The feed answered 404.' }))).toMatch(
      /^The feed answered 404\. It stopped syncing/,
    )
    expect(statusNote(item({ lastError: 'Timed out.' }))).toBe('The last sync failed: Timed out.')
  })

  it('shows a key as its last four characters only, never more', () => {
    expect(keyHint(item())).toBeNull()
    expect(keyHint(item({ hasSecret: true, secretLast4: '1234' }))).toBe('•••• 1234')
    expect(keyHint(item({ hasSecret: true, secretLast4: null }))).toMatch(/^Stored/)
    expect(keyHint(item({ hasSecret: false }))).toBe('No key stored')
  })

  it('uses the route’s retired and kept after a removal', () => {
    expect(removedLine({ retired: 1, kept: 12 })).toBe(
      'Removed. 1 unapproved event withdrawn, 12 live events kept as your own.',
    )
  })

  it('describes test and sync results', () => {
    expect(testLine({ ok: true, count: 3, sample: [], message: null })).toBe('It works: 3 upcoming events found.')
    expect(testLine({ ok: false, count: 0, sample: [], message: 'Wrong key.' })).toBe('Wrong key.')
    const base = { id: 'c1', ok: true, fetched: 4, created: 0, updated: 0, retired: 0, unchanged: 4 } as const
    expect(syncResultLine({ ...base, status: 'active', error: null })).toBe(
      'Synced: nothing changed (4 upcoming events).',
    )
    expect(syncResultLine({ ...base, created: 2, retired: 1, status: 'active', error: null })).toMatch(
      /^Synced: 2 new, 1 withdrawn\./,
    )
  })
})

describe('connect body', () => {
  it('splits settings from the key, numbers as numbers, an empty label as null', () => {
    expect(connectBody(chamber, { association: ' 1234 ', secret: ' abc ' }, '  ')).toEqual({
      provider: 'chambermaster',
      label: null,
      config: { association: 1234 },
      secret: 'abc',
    })
    expect(connectBody(ical, { url: 'https://c.example/a.ics' }, 'Main')).toEqual({
      provider: 'ical',
      label: 'Main',
      config: { url: 'https://c.example/a.ics' },
    })
    // Not a number: passed as typed, so the server's sentence explains it.
    expect(connectBody(chamber, { association: '12a' }, '').config).toEqual({ association: '12a' })
  })
})

describe('the review queue by calendar', () => {
  const q = (id: number, source: string | null, partner = 1): ReviewQueueItem => ({
    kind: 'event',
    id,
    title: `E${id}`,
    status: 'in_review',
    updatedAt: null,
    submitter: null,
    partner: { id: partner, name: partner === 1 ? 'Tioga Chamber' : 'Cortland Chamber' },
    source,
    importedFrom: source ? { provider: 'chambermaster', name: 'ChamberMaster / GrowthZone', label: null } : null,
  })
  const items = [q(1, 'a'), q(2, 'a'), q(3, null), q(4, 'b', 2)]

  it('makes one chip per connection, with its organization', () => {
    expect(sourceChips(items)).toEqual([
      { value: 'b', label: 'ChamberMaster / GrowthZone · Cortland Chamber', count: 1 },
      { value: 'a', label: 'ChamberMaster / GrowthZone · Tioga Chamber', count: 2 },
    ])
    expect(sourceChips([q(9, null)])).toEqual([])
  })

  it('filters by connection and keeps it in the address', () => {
    expect(filterQueue(items, { source: 'a' }).map((i) => i.id)).toEqual([1, 2])
    expect(queueQuery({ source: 'a' })).toEqual({ source: 'a' })
    expect(importedMark(items[0]!)).toBe('Imported · ChamberMaster / GrowthZone')
    expect(importedMark({ importedFrom: null })).toBe('Imported')
  })
})
