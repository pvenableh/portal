import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  FEED_LIMITS,
  FeedError,
  checkFeedUrl,
  fetchFeed,
  isPublicAddress,
  type FeedDeps,
} from '../../server/utils/integrations/feed'
import { fakeFeed, response } from './helpers'

const code = async (run: Promise<unknown>) =>
  run.then(
    () => 'ok',
    (err) => (err instanceof FeedError ? err.code : `not a FeedError: ${err}`),
  )

describe('feed addresses', () => {
  it('accepts only plain https addresses', () => {
    expect(checkFeedUrl('https://calendar.example.org/a.ics?x=1').hostname).toBe('calendar.example.org')
    for (const bad of [
      'http://calendar.example.org/a.ics',
      'ftp://calendar.example.org/a.ics',
      'file:///etc/passwd',
      'https://user:pass@calendar.example.org/a.ics',
      'https://calendar.example.org:8443/a.ics',
      'https://localhost/a.ics',
      'not a url',
    ]) {
      expect(() => checkFeedUrl(bad), bad).toThrowError(FeedError)
    }
  })

  it('knows private, loopback, link-local and other non-public addresses', () => {
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.1',
      '172.31.255.255',
      '192.168.1.10',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '224.0.0.1',
      '255.255.255.255',
      '::1',
      '::',
      'fe80::1',
      'fc00::1',
      'fd12:3456::1',
      'ff02::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
      '::ffff:10.0.0.1',
      '2001:db8::1',
      '64:ff9b::7f00:1',
      'not-an-address',
    ]) {
      expect(isPublicAddress(address), address).toBe(false)
    }
    for (const address of ['93.184.216.34', '8.8.8.8', '172.32.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8']) {
      expect(isPublicAddress(address), address).toBe(true)
    }
  })
})

describe('fetching a feed', () => {
  afterEach(() => vi.useRealTimers())

  it('returns the body and sends the headers to the checked address', async () => {
    const { deps, requests } = fakeFeed(() => response(200, '﻿BEGIN:VCALENDAR', { 'content-type': 'text/calendar' }))
    const result = await fetchFeed('https://calendar.example.org/a.ics', { headers: { 'X-ApiKey': 'k' } }, deps)
    expect(result).toEqual({ text: 'BEGIN:VCALENDAR', contentType: 'text/calendar' })
    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatchObject({
      address: '93.184.216.34',
      headers: { 'X-ApiKey': 'k', 'accept-encoding': 'identity' },
    })
  })

  it('refuses a host that resolves to a private address, before any request', async () => {
    for (const address of ['10.0.0.5', '127.0.0.1', '169.254.169.254', 'fd00::1']) {
      const transport = vi.fn()
      const deps: FeedDeps = { lookup: async () => [{ address, family: address.includes(':') ? 6 : 4 }], transport }
      expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, deps)), address).toBe('private')
      expect(transport).not.toHaveBeenCalled()
    }
  })

  it('refuses a host with one public and one private address', async () => {
    const transport = vi.fn()
    const deps: FeedDeps = {
      lookup: async () => [
        { address: '93.184.216.34', family: 4 },
        { address: '192.168.0.10', family: 4 },
      ],
      transport,
    }
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, deps))).toBe('private')
    expect(transport).not.toHaveBeenCalled()
  })

  it('refuses a private IP written straight into the address, without a lookup', async () => {
    const lookup = vi.fn()
    const transport = vi.fn()
    expect(await code(fetchFeed('https://192.168.1.1/a.ics', {}, { lookup, transport }))).toBe('private')
    expect(await code(fetchFeed('https://[::1]/a.ics', {}, { lookup, transport }))).toBe('private')
    expect(lookup).not.toHaveBeenCalled()
    expect(transport).not.toHaveBeenCalled()
  })

  it('refuses http and a host that does not resolve', async () => {
    const { deps } = fakeFeed(() => response(200, 'x'))
    expect(await code(fetchFeed('http://calendar.example.org/a.ics', {}, deps))).toBe('url')
    const failing: FeedDeps = { ...deps, lookup: async () => Promise.reject(new Error('ENOTFOUND')) }
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, failing))).toBe('dns')
  })

  it('follows a redirect on the same host and checks the address again', async () => {
    const lookups: string[] = []
    const { deps, requests } = fakeFeed((url) =>
      url.pathname === '/old.ics' ? response(302, '', { location: '/new.ics' }) : response(200, 'moved'),
    )
    const counted: FeedDeps = {
      ...deps,
      lookup: async (host) => {
        lookups.push(host)
        return deps.lookup(host)
      },
    }
    expect((await fetchFeed('https://calendar.example.org/old.ics', {}, counted)).text).toBe('moved')
    expect(requests.map((r) => r.url)).toEqual([
      'https://calendar.example.org/old.ics',
      'https://calendar.example.org/new.ics',
    ])
    expect(lookups).toHaveLength(2)
  })

  it('refuses a redirect to another host, to http, and a redirect loop', async () => {
    const elsewhere = fakeFeed(() => response(302, '', { location: 'https://internal.example.net/a.ics' }))
    expect(
      await code(fetchFeed('https://calendar.example.org/a.ics', { headers: { 'X-ApiKey': 'k' } }, elsewhere.deps)),
    ).toBe('redirect')
    // The key was sent to the first host only.
    expect(elsewhere.requests).toHaveLength(1)

    const downgrade = fakeFeed(() => response(301, '', { location: 'http://calendar.example.org/a.ics' }))
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, downgrade.deps))).toBe('redirect')

    const loop = fakeFeed(() => response(302, '', { location: '/a.ics' }))
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, loop.deps))).toBe('redirect')
    expect(loop.requests).toHaveLength(FEED_LIMITS.maxRedirects + 1)
  })

  it('refuses a body over 5 MB, declared or not', async () => {
    const declared = fakeFeed(() => response(200, 'x', { 'content-length': String(FEED_LIMITS.maxBytes + 1) }))
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, declared.deps))).toBe('too-large')

    const megabyte = new Uint8Array(1024 * 1024)
    const streamed = fakeFeed(() =>
      response(
        200,
        Array.from({ length: 6 }, () => megabyte),
      ),
    )
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, streamed.deps))).toBe('too-large')

    const fits = fakeFeed(() =>
      response(
        200,
        Array.from({ length: 5 }, () => megabyte),
      ),
    )
    expect((await fetchFeed('https://calendar.example.org/a.ics', {}, fits.deps)).text).toHaveLength(5 * 1024 * 1024)
  })

  it('gives up after ten seconds', async () => {
    vi.useFakeTimers()
    const { deps } = fakeFeed(() => new Promise(() => {}))
    const pending = code(fetchFeed('https://calendar.example.org/a.ics', {}, deps))
    await vi.advanceTimersByTimeAsync(FEED_LIMITS.timeoutMs + 1)
    expect(await pending).toBe('timeout')
  })

  it('reports refusals and errors without the address or the key', async () => {
    const denied = fakeFeed(() => response(401, 'no'))
    const failed = fakeFeed(() => response(500, 'boom'))
    for (const feed of [denied, failed]) {
      const err = await fetchFeed(
        'https://calendar.example.org/secret-token.ics',
        { headers: { 'X-ApiKey': 'KEY123' } },
        feed.deps,
      ).catch((e) => e)
      expect(err).toBeInstanceOf(FeedError)
      expect(err.message).not.toMatch(/secret-token|KEY123|calendar\.example/)
    }
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, denied.deps))).toBe('auth')
    expect(await code(fetchFeed('https://calendar.example.org/a.ics', {}, failed.deps))).toBe('http')
    const broken: FeedDeps = {
      ...denied.deps,
      transport: async () => Promise.reject(new Error('ECONNRESET https://calendar.example.org')),
    }
    const err = await fetchFeed('https://calendar.example.org/a.ics', {}, broken).catch((e) => e)
    expect(err.code).toBe('network')
    expect(err.message).not.toMatch(/calendar\.example/)
  })
})
