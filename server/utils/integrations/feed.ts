import { lookup as dnsLookup } from 'node:dns/promises'
import { request } from 'node:https'
import { BlockList, isIP } from 'node:net'

// The only way an integration reaches another server (docs/manage-upgrade-plan.md §8, "Guards"). A feed address is
// typed by a partner, so it is treated as hostile:
// - https only, default port, no credentials in the address;
// - the host is resolved first and every address it has must be public (no loopback, private, link-local, CGNAT,
//   multicast or documentation ranges, IPv4 or IPv6), and the connection is then made to that checked address, so a
//   second DNS answer can't swap in a private one;
// - redirects are followed by hand, at most three, and only to the same host (each hop is checked again);
// - ten seconds for the whole exchange, five megabytes of body, no compressed responses.
// Errors carry a fixed message for the person and a code for the log. Neither ever holds the address or a header:
// calendar links can carry private tokens, and API keys travel in headers.

export const FEED_LIMITS = { timeoutMs: 10_000, maxBytes: 5 * 1024 * 1024, maxRedirects: 3 } as const

export type FeedErrorCode =
  'url' | 'private' | 'dns' | 'redirect' | 'timeout' | 'too-large' | 'http' | 'auth' | 'network' | 'parse'

export class FeedError extends Error {
  constructor(
    public code: FeedErrorCode,
    message: string,
    public status?: number,
  ) {
    super(message)
    this.name = 'FeedError'
  }
}

export interface FeedAddress {
  address: string
  family: 4 | 6
}

export interface FeedResponse {
  status: number
  headers: Record<string, string | undefined>
  body: AsyncIterable<Uint8Array>
  close(): void
}

/** Injectable for tests: how a host is resolved, and how one GET is made to an already-checked address. */
export interface FeedDeps {
  lookup(host: string): Promise<FeedAddress[]>
  transport(
    url: URL,
    address: FeedAddress,
    init: { headers: Record<string, string>; signal: AbortSignal },
  ): Promise<FeedResponse>
}

const blocked = new BlockList()
for (const [net, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
] as const) {
  blocked.addSubnet(net, prefix, 'ipv4')
}
for (const [net, prefix] of [
  ['::', 127], // unspecified and loopback
  ['64:ff9b::', 96], // NAT64
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001::', 23], // Teredo, benchmarking, ORCHID and the other special blocks
  ['2001:db8::', 32],
  ['2002::', 16], // 6to4
  ['fc00::', 7],
  ['fe80::', 10],
  ['fec0::', 10],
  ['ff00::', 8],
] as const) {
  blocked.addSubnet(net, prefix, 'ipv6')
}

/** True for an address on the public internet. IPv4-mapped IPv6 addresses are judged as their IPv4 address. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address)
  if (!family) return false
  if (family === 4) return !blocked.check(address, 'ipv4')
  const mapped = address.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped) return !blocked.check(mapped[1]!, 'ipv4')
  // BlockList also matches IPv4 rules against the hex form of a mapped address (::ffff:7f00:1).
  return !blocked.check(address, 'ipv6')
}

const bareHost = (url: URL) => url.hostname.replace(/^\[|\]$/g, '')

/** A feed address that may be fetched: https, default port, no credentials. Throws FeedError('url'). */
export function checkFeedUrl(raw: string): URL {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new FeedError('url', 'Use a full address starting with https://')
  }
  if (url.protocol !== 'https:') throw new FeedError('url', 'The address must start with https://')
  if (url.username || url.password) throw new FeedError('url', 'The address can’t contain a user name or password.')
  if (url.port && url.port !== '443') throw new FeedError('url', 'The address can’t name a port.')
  const host = bareHost(url)
  if (!host.includes('.') && !isIP(host)) throw new FeedError('url', 'Use a full address.')
  // An address written as an IP is judged now; a name is judged after it is resolved (fetchFeed).
  if (isIP(host) && !isPublicAddress(host)) throw new FeedError('private', 'That address isn’t on the public internet.')
  return url
}

async function publicAddress(url: URL, deps: FeedDeps): Promise<FeedAddress> {
  const host = bareHost(url)
  const literal = isIP(host)
  let addresses: FeedAddress[]
  if (literal) addresses = [{ address: host, family: literal as 4 | 6 }]
  else {
    try {
      addresses = await deps.lookup(host)
    } catch {
      throw new FeedError('dns', 'That address couldn’t be found.')
    }
  }
  if (!addresses.length) throw new FeedError('dns', 'That address couldn’t be found.')
  // Every answer must be public: a host that resolves to both a public and a private address is refused.
  if (!addresses.every((a) => isPublicAddress(a.address))) {
    throw new FeedError('private', 'That address isn’t on the public internet.')
  }
  return addresses[0]!
}

const defaultDeps: FeedDeps = {
  async lookup(host) {
    const found = await dnsLookup(host, { all: true, verbatim: true })
    return found.map((a) => ({ address: a.address, family: a.family === 6 ? 6 : 4 }))
  },
  transport(url, address, init) {
    return new Promise((resolve, reject) => {
      const host = bareHost(url)
      const req = request(
        {
          protocol: 'https:',
          hostname: host,
          port: 443,
          path: `${url.pathname}${url.search}`,
          method: 'GET',
          headers: init.headers,
          signal: init.signal,
          agent: false,
          // Connect to the address that was checked, whatever DNS says now.
          lookup: (_host, options, callback) => {
            const cb = callback as (err: Error | null, address: unknown, family?: number) => void
            if (typeof options === 'object' && options?.all) cb(null, [address])
            else cb(null, address.address, address.family)
          },
        },
        (res) => {
          const headers: Record<string, string | undefined> = {}
          for (const [k, v] of Object.entries(res.headers)) headers[k] = Array.isArray(v) ? v[0] : v
          resolve({ status: res.statusCode ?? 0, headers, body: res, close: () => res.destroy() })
        },
      )
      req.on('error', reject)
      req.end()
    })
  },
}

export interface FeedResult {
  text: string
  contentType: string | null
}

/**
 * GET a feed as text, with every guard above. `headers` are sent on every hop (they only ever go to the first host:
 * a redirect to another host is refused).
 */
export async function fetchFeed(
  raw: string,
  options: { headers?: Record<string, string>; accept?: string } = {},
  deps: Partial<FeedDeps> = {},
): Promise<FeedResult> {
  const d: FeedDeps = { ...defaultDeps, ...deps }
  const first = checkFeedUrl(raw)
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new FeedError('timeout', 'The feed took too long to answer.'))
    }, FEED_LIMITS.timeoutMs)
  })
  const headers = {
    accept: options.accept ?? '*/*',
    'accept-encoding': 'identity',
    'user-agent': 'so-tier-portal-feeds/1.0 (+https://so-tier.com)',
    ...options.headers,
  }

  const run = async (): Promise<FeedResult> => {
    let url = first
    for (let hop = 0; ; hop++) {
      const address = await publicAddress(url, d)
      let res: FeedResponse
      try {
        res = await d.transport(url, address, { headers, signal: controller.signal })
      } catch (err) {
        if (err instanceof FeedError) throw err
        throw new FeedError('network', 'The feed couldn’t be reached.')
      }
      if (res.status >= 300 && res.status < 400) {
        res.close()
        const location = res.headers.location
        if (!location || hop >= FEED_LIMITS.maxRedirects)
          throw new FeedError('redirect', 'The feed redirects too often.')
        let next: URL
        try {
          next = checkFeedUrl(new URL(location, url).toString())
        } catch {
          throw new FeedError('redirect', 'The feed redirects somewhere that isn’t allowed.')
        }
        if (bareHost(next).toLowerCase() !== bareHost(first).toLowerCase()) {
          throw new FeedError('redirect', 'The feed redirects to another site. Use its final address.')
        }
        url = next
        continue
      }
      if (res.status === 401 || res.status === 403) {
        res.close()
        throw new FeedError(
          'auth',
          'The feed refused the request. Check the key or that the feed is public.',
          res.status,
        )
      }
      if (res.status < 200 || res.status >= 300) {
        res.close()
        throw new FeedError('http', `The feed answered with an error (${res.status}).`, res.status)
      }
      const declared = Number(res.headers['content-length'])
      if (Number.isFinite(declared) && declared > FEED_LIMITS.maxBytes) {
        res.close()
        throw new FeedError('too-large', 'The feed is too large (over 5 MB).')
      }
      const chunks: Uint8Array[] = []
      let size = 0
      try {
        for await (const chunk of res.body) {
          size += chunk.byteLength
          if (size > FEED_LIMITS.maxBytes) throw new FeedError('too-large', 'The feed is too large (over 5 MB).')
          chunks.push(chunk)
        }
      } catch (err) {
        res.close()
        if (err instanceof FeedError) throw err
        throw new FeedError('network', 'The feed stopped before it finished.')
      }
      const text = new TextDecoder('utf-8').decode(Buffer.concat(chunks)).replace(/^\uFEFF/, '')
      return { text, contentType: res.headers['content-type'] ?? null }
    }
  }

  try {
    return await Promise.race([run(), timeout])
  } finally {
    clearTimeout(timer)
    controller.abort()
  }
}
