import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

// Secrets of partner integrations (a chamber's API key) are encrypted before they reach Directus, so someone with
// Studio access on the shared instance sees ciphertext. AES-256-GCM, a fresh 12-byte nonce per value, and the row's
// partner and provider as associated data, so a ciphertext pasted onto another row doesn't decrypt.
//
// The key is NUXT_INTEGRATIONS_KEY (Vercel only), read from the environment at request time: never runtime config,
// never baked into the build, never logged. 32 random bytes as base64 or hex: `openssl rand -base64 32`.
// Losing it means every key is typed in again; nothing else breaks.

const VERSION = 'v1'

export class IntegrationsKeyError extends Error {
  constructor(
    public code: 'missing' | 'malformed' | 'unreadable',
    message: string,
  ) {
    super(message)
    this.name = 'IntegrationsKeyError'
  }
}

/** The key, or null when it isn't set. Throws when it is set but isn't 32 bytes. */
export function integrationsKey(raw: string | undefined = process.env.NUXT_INTEGRATIONS_KEY): Buffer | null {
  const value = raw?.trim()
  if (!value) return null
  const key = /^[0-9a-f]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64')
  if (key.length !== 32) {
    throw new IntegrationsKeyError('malformed', 'NUXT_INTEGRATIONS_KEY must be 32 bytes (openssl rand -base64 32).')
  }
  return key
}

function requireKey(key: Buffer | null | undefined): Buffer {
  if (!key) throw new IntegrationsKeyError('missing', 'NUXT_INTEGRATIONS_KEY is not set, so keys can’t be stored.')
  return key
}

const b64 = (b: Buffer) => b.toString('base64url')

/** `v1.<nonce>.<tag>.<ciphertext>`, base64url. `context` ties the value to its row (partner and provider). */
export function encryptSecret(plain: string, context: string, key: Buffer | null = integrationsKey()): string {
  const k = requireKey(key)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', k, iv)
  cipher.setAAD(Buffer.from(context, 'utf8'))
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return [VERSION, b64(iv), b64(cipher.getAuthTag()), b64(body)].join('.')
}

/** Throws IntegrationsKeyError when the key is missing or the value doesn't decrypt (wrong key, edited, moved). */
export function decryptSecret(stored: string, context: string, key: Buffer | null = integrationsKey()): string {
  const k = requireKey(key)
  const [version, iv, tag, body] = stored.split('.')
  try {
    if (version !== VERSION || !iv || !tag || body === undefined) throw new Error('format')
    const decipher = createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64url'))
    decipher.setAAD(Buffer.from(context, 'utf8'))
    decipher.setAuthTag(Buffer.from(tag, 'base64url'))
    return Buffer.concat([decipher.update(Buffer.from(body, 'base64url')), decipher.final()]).toString('utf8')
  } catch {
    // Never the cause: it can quote bytes of the value.
    throw new IntegrationsKeyError('unreadable', 'The stored key can’t be read. Enter it again.')
  }
}

/** The associated data of a row's secret. */
export const secretContext = (partner: number, provider: string) => `${partner}:${provider}`

/** What a screen may show of a stored key: its last four characters, or nothing when the key is too short for that. */
export function secretLast4(plain: string): string | null {
  return plain.length >= 12 ? plain.slice(-4) : null
}
