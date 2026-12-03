import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { chambermasterProvider } from '../../server/utils/integrations/chambermaster'
import { icalProvider, parseIcal } from '../../server/utils/integrations/ical'
import { finishEvents, instantOf, todayIn, wallIn } from '../../server/utils/integrations/normalise'
import { integrationProvider, providerInfo } from '../../server/utils/integrations/providers'
import { NOW, fakeFeed, response } from './helpers'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

describe('the region’s clock', () => {
  it('converts both ways across the clock change', () => {
    expect(wallIn(new Date('2027-01-15T17:00:00Z'))).toMatchObject({ day: 15, hour: 12 })
    expect(wallIn(new Date('2027-07-15T17:00:00Z'))).toMatchObject({ day: 15, hour: 13 })
    const wall = { year: 2027, month: 3, day: 18, hour: 12, minute: 0, second: 0 }
    expect(instantOf(wall, 'America/Chicago').toISOString()).toBe('2027-03-18T17:00:00.000Z')
    expect(instantOf(wall, 'America/New_York').toISOString()).toBe('2027-03-18T16:00:00.000Z')
    expect(todayIn(new Date('2027-03-02T03:30:00Z'))).toBe('2027-03-01')
  })
})

describe('ChamberMaster adapter', () => {
  const config = { association: 2635 }

  it('asks ChamberMaster for the association’s events with the key in a header', async () => {
    const { deps, requests } = fakeFeed(() => response(200, fixture('chambermaster.json')))
    await chambermasterProvider.fetchEvents(config, 'KEY-abcdef123456', { feed: deps, now: NOW })
    expect(requests).toHaveLength(1)
    expect(requests[0]!.url).toBe(
      'https://secure2.chambermaster.com/api/associations(2635)/events/details?$orderby=StartTime',
    )
    expect(requests[0]!.headers['X-ApiKey']).toBe('KEY-abcdef123456')
    expect(requests[0]!.url).not.toContain('KEY-')
  })

  it('returns approved, upcoming events in the one shape', async () => {
    const { deps } = fakeFeed(() => response(200, fixture('chambermaster.json')))
    const { events, truncated } = await chambermasterProvider.fetchEvents(config, 'k', { feed: deps, now: NOW })
    expect(truncated).toBe(false)
    expect(events.map((e) => e.foreignKey)).toEqual(['4101', '4103'])
    expect(events[0]).toEqual({
      foreignKey: '4101',
      title: 'Business After Hours',
      date: '2027-03-14',
      time: '17:30:00',
      start: '2027-03-14T17:30:00',
      end: '2027-03-14T19:00:00',
      description: '<p onclick="x()">Meet <strong>local</strong> owners.</p><script>alert(1)</script>',
      location: '12 Main St, Oneonta',
      admission: 'Free for members',
      link: 'https://chamber.example/events/4101',
      registrationUrl: 'https://chamber.example/register/4101',
      contact: 'Pat Example',
      contactEmail: 'pat@chamber.example',
    })
    // A javascript: link and a bad email don't survive; a missing end is null.
    expect(events[1]).toMatchObject({ link: null, contactEmail: null, end: null, time: '18:00:00' })
  })

  it('fails in words when the key is refused, missing, or the answer isn’t a list', async () => {
    const refused = fakeFeed(() => response(401, 'Unauthorized'))
    const test = await chambermasterProvider.test(config, 'wrong', { feed: refused.deps, now: NOW })
    expect(test).toMatchObject({ ok: false, count: 0 })
    expect(test.message).toMatch(/refused/)
    expect(test.message).not.toContain('wrong')

    const noKey = await chambermasterProvider.test(config, null, { feed: refused.deps, now: NOW })
    expect(noKey.message).toMatch(/API key/)

    const html = fakeFeed(() => response(200, '<html>Sign in</html>'))
    expect((await chambermasterProvider.test(config, 'k', { feed: html.deps, now: NOW })).message).toMatch(
      /list of events/,
    )
    const object = fakeFeed(() => response(200, '{"error":"nope"}'))
    expect((await chambermasterProvider.test(config, 'k', { feed: object.deps, now: NOW })).ok).toBe(false)
  })

  it('tests a good connection with a count and a sample', async () => {
    const { deps } = fakeFeed(() => response(200, fixture('chambermaster.json')))
    expect(await chambermasterProvider.test(config, 'k', { feed: deps, now: NOW })).toEqual({
      ok: true,
      count: 2,
      sample: [
        { title: 'Business After Hours', date: '2027-03-14' },
        { title: 'Annual Dinner', date: '2027-04-02' },
      ],
      message: null,
    })
  })

  it('checks its settings', () => {
    expect(chambermasterProvider.config.parse({ association: '2635' })).toEqual({ association: 2635 })
    expect(chambermasterProvider.config.safeParse({ association: '26x' }).success).toBe(false)
    expect(chambermasterProvider.config.safeParse({ association: -1 }).success).toBe(false)
    expect(chambermasterProvider.config.safeParse({}).success).toBe(false)
  })
})

describe('iCal adapter', () => {
  const config = { url: 'https://calendar.example.org/events.ics' }
  const fetched = async () => {
    const { deps } = fakeFeed(() => response(200, fixture('calendar.ics'), { 'content-type': 'text/calendar' }))
    return icalProvider.fetchEvents(config, null, { feed: deps, now: NOW })
  }

  it('reads single events: text unescaped and unfolded, organizer, link', async () => {
    const { events } = await fetched()
    expect(events.find((e) => e.foreignKey === 'open-house@example.org')).toEqual({
      foreignKey: 'open-house@example.org',
      title: 'Open House, Spring',
      date: '2027-03-14',
      time: '18:00:00',
      start: '2027-03-14T18:00:00',
      end: '2027-03-14T20:00:00',
      description: 'Come and see the new space.\nRefreshments provided. This line is folded.',
      location: '45 River Rd, Owego',
      admission: null,
      link: 'https://example.org/open-house',
      registrationUrl: null,
      contact: 'Sam Organizer',
      contactEmail: 'sam@example.org',
    })
  })

  it('shows every time in the region’s clock', async () => {
    const { events } = await fetched()
    const by = (key: string) => events.find((e) => e.foreignKey === key)!
    // 23:00 UTC on 16 March is 19:00 in New York (daylight time began on the 14th).
    expect(by('utc-talk@example.org')).toMatchObject({
      date: '2027-03-16',
      time: '19:00:00',
      end: '2027-03-16T20:30:00',
    })
    expect(by('chicago@example.org')).toMatchObject({
      date: '2027-03-18',
      time: '13:00:00',
      end: '2027-03-18T14:00:00',
    })
    expect(by('all-day@example.org')).toMatchObject({
      date: '2027-03-20',
      time: null,
      start: '2027-03-20T00:00:00',
      end: null,
    })
  })

  it('expands a repeating event: one row per upcoming occurrence, skipped and changed dates honoured', async () => {
    const { events } = await fetched()
    const series = events.filter((e) => e.foreignKey.startsWith('weekly@example.org#'))
    expect(series.map((e) => [e.foreignKey, e.time, e.title])).toEqual([
      ['weekly@example.org#20270301', '08:30:00', 'Weekly Networking'],
      ['weekly@example.org#20270315', '10:00:00', 'Weekly Networking (at the library)'],
      ['weekly@example.org#20270322', '08:30:00', 'Weekly Networking'],
      ['weekly@example.org#20270329', '08:30:00', 'Weekly Networking'],
    ])
  })

  it('leaves out cancelled and past events, in start order', async () => {
    const { events, truncated } = await fetched()
    expect(truncated).toBe(false)
    expect(events).toHaveLength(8)
    expect(events.some((e) => /Called off|Last month/.test(e.title))).toBe(false)
    expect(events.map((e) => e.start)).toEqual([...events.map((e) => e.start)].sort())
  })

  it('does not run away on a rule that repeats every second, for ever', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      ...Array.from({ length: 50 }, (_, i) => [
        'BEGIN:VEVENT',
        `UID:spin-${i}@example.org`,
        'SUMMARY:Spin',
        'DTSTART:19700101T000000Z',
        'RRULE:FREQ=SECONDLY',
        'END:VEVENT',
      ]).flat(),
      'END:VCALENDAR',
    ].join('\r\n')
    const started = Date.now()
    expect(parseIcal(ics, NOW)).toEqual([])
    expect(Date.now() - started).toBeLessThan(5000)
  })

  it('says so when the address isn’t a calendar', async () => {
    for (const body of ['<!doctype html><title>Sign in</title>', '', 'BEGIN:VCARD\r\nVERSION:3.0\r\nEND:VCARD']) {
      const { deps } = fakeFeed(() => response(200, body))
      const result = await icalProvider.test(config, null, { feed: deps, now: NOW })
      expect(result, body).toMatchObject({ ok: false, message: 'That address didn’t return a calendar feed.' })
    }
  })

  it('checks its settings: https only, webcal accepted, nothing private by name', () => {
    expect(icalProvider.config.parse({ url: ' webcal://calendar.example.org/a.ics ' })).toEqual({
      url: 'https://calendar.example.org/a.ics',
    })
    for (const url of [
      'http://calendar.example.org/a.ics',
      'https://localhost/a.ics',
      'https://u:p@example.org/a.ics',
      '',
    ]) {
      expect(icalProvider.config.safeParse({ url }).success, url).toBe(false)
    }
    expect(icalProvider.needsSecret).toBe(false)
  })
})

describe('caps', () => {
  it('keeps 500 events per run and says the feed was cut', () => {
    const raw = Array.from({ length: 620 }, (_, i) => ({
      foreignKey: `e${i}`,
      title: `Event ${i}`,
      date: '2027-04-01',
      time: `${String(i % 24).padStart(2, '0')}:00:00`,
    }))
    const { events, truncated } = finishEvents(raw, NOW)
    expect(events).toHaveLength(500)
    expect(truncated).toBe(true)
  })

  it('caps every field, drops duplicates and rows without an id, a title or a real date', () => {
    const long = 'x'.repeat(30_000)
    const { events } = finishEvents(
      [
        {
          foreignKey: 'a',
          title: `<b>${long}</b>`,
          date: '2027-04-01',
          time: '25:99',
          description: long,
          location: long,
          link: `https://e.example/${long}`,
        },
        { foreignKey: 'a', title: 'Twin', date: '2027-04-02', time: null },
        { foreignKey: '', title: 'No id', date: '2027-04-02', time: null },
        { foreignKey: 'b', title: '   ', date: '2027-04-02', time: null },
        { foreignKey: 'c', title: 'Bad date', date: '2027-02-31x', time: null },
        { foreignKey: 'k'.repeat(400), title: 'Long id', date: '2027-04-03', time: null },
      ],
      NOW,
    )
    expect(events).toHaveLength(2)
    expect(events[0]!.title).toHaveLength(200)
    expect(events[0]!.time).toBeNull()
    expect(events[0]!.description).toHaveLength(20_000)
    expect(events[0]!.location).toHaveLength(300)
    expect(events[0]!.link).toBeNull()
    expect(events[1]!.foreignKey).toMatch(/^sha256:[0-9a-f]{64}$/)
  })
})

describe('providers', () => {
  it('lists what the form asks for, and never a key', () => {
    const info = providerInfo()
    expect(info.map((p) => p.id)).toEqual(['chambermaster', 'ical'])
    expect(info[0]!.fields.map((f) => [f.key, f.kind])).toEqual([
      ['association', 'number'],
      ['secret', 'secret'],
    ])
    expect(info[1]!.fields.map((f) => f.key)).toEqual(['url'])
    expect(integrationProvider('constructor')).toBeUndefined()
    expect(integrationProvider('ical')?.id).toBe('ical')
  })
})
