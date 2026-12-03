import { describe, expect, it, vi } from 'vitest'
import { FeedError } from '../../server/utils/integrations/feed'
import { failureEmail } from '../../server/utils/integrations/notify'
import { syncIntegration, type IntegrationFailure } from '../../server/utils/integrations/sync'
import type { IntegrationProvider } from '../../server/utils/integrations/types'
import { NOW, UUID, memoryStore, row } from './helpers'

// "Three failures in a row set status: error and email the owner" (manage-upgrade-plan §8): the sync calls `notify`
// once, at the turn to error. notify.ts sends the email; here a mock stands in for it.

const CONN = UUID(1)

function failingProvider(): IntegrationProvider<any> {
  return {
    id: 'ical',
    name: 'Fake',
    description: '',
    fields: [],
    needsSecret: false,
    config: { safeParse: (v: unknown) => ({ success: true, data: v }) } as any,
    test: vi.fn(),
    fetchEvents: async () => {
      throw new FeedError('http', 'The feed answered with an error (500).')
    },
    sourceKey: () => 'x',
  } as any
}

describe('telling the owners when a connection stops syncing', () => {
  it('notifies once, on the third failure in a row, and not again while it stays in error', async () => {
    const m = memoryStore({ rows: [row()] })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const told: IntegrationFailure[] = []
    const deps = {
      store: m.store,
      providers: failingProvider,
      now: () => NOW,
      notify: async (f: IntegrationFailure) => {
        told.push(f)
      },
    }
    for (let i = 0; i < 5; i++) await syncIntegration(m.rows.get(CONN)!, deps)
    expect(told).toHaveLength(1)
    expect(told[0]).toMatchObject({ failures: 3, message: 'The feed answered with an error (500).' })
    expect(told[0]!.row.id).toBe(CONN)
    warn.mockRestore()
  })

  it('tells them again after it recovered and failed three more times', async () => {
    const m = memoryStore({ rows: [row({ status: 'error', failures: 3 })] })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const notify = vi.fn(async () => {})
    const ok = {
      store: m.store,
      providers: () => ({ ...failingProvider(), fetchEvents: async () => ({ events: [], truncated: false }) }),
      now: () => NOW,
      notify,
    }
    await syncIntegration(m.rows.get(CONN)!, ok as any)
    expect(m.rows.get(CONN)!.status).toBe('active')
    for (let i = 0; i < 3; i++) await syncIntegration(m.rows.get(CONN)!, { ...ok, providers: failingProvider } as any)
    expect(notify).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('never notifies for a paused connection, and a failing notifier never breaks the run', async () => {
    const paused = memoryStore({ rows: [row({ status: 'paused', failures: 5 })] })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const notify = vi.fn(async () => {})
    await syncIntegration(paused.rows.get(CONN)!, {
      store: paused.store,
      providers: failingProvider,
      now: () => NOW,
      notify,
    })
    expect(notify).not.toHaveBeenCalled()

    const m = memoryStore({ rows: [row({ failures: 2 })] })
    const result = await syncIntegration(m.rows.get(CONN)!, {
      store: m.store,
      providers: failingProvider,
      now: () => NOW,
      notify: async () => {
        throw new Error('mailer down')
      },
    })
    expect(result).toMatchObject({ ok: false, status: 'error' })
    expect(m.rows.get(CONN)).toMatchObject({ status: 'error', failures: 3 })
    warn.mockRestore()
  })

  it('writes the email in words, linking to the connection, with no feed address', () => {
    const mail = failureEmail({
      partnerName: 'Tioga Chamber',
      title: 'ChamberMaster / GrowthZone',
      message: 'ChamberMaster refused the key.',
      url: 'https://so-tier.com/manage/partner/9/integrations',
      appName: 'SO-TIER',
    })
    expect(mail.subject).toBe('ChamberMaster / GrowthZone stopped syncing on SO-TIER')
    expect(mail.paragraphs.join(' ')).toContain('The last error: ChamberMaster refused the key.')
    expect(mail.cta.url).toBe('https://so-tier.com/manage/partner/9/integrations')
    expect(JSON.stringify(mail)).not.toMatch(/\.ics|calendar\.example/)
  })
})
