import { describe, expect, it } from 'vitest'
import {
  IntegrationsKeyError,
  decryptSecret,
  encryptSecret,
  integrationsKey,
  secretContext,
  secretLast4,
} from '../../server/utils/integrations/crypto'
import { KEY } from './helpers'

describe('integration secrets', () => {
  const context = secretContext(9, 'chambermaster')

  it('round-trips a key and never stores it readable', () => {
    const stored = encryptSecret('cm-live-key-ABCD1234', context, KEY)
    expect(stored).toMatch(/^v1\.[\w-]+\.[\w-]+\.[\w-]+$/)
    expect(stored).not.toContain('ABCD1234')
    expect(decryptSecret(stored, context, KEY)).toBe('cm-live-key-ABCD1234')
  })

  it('uses a fresh nonce each time', () => {
    expect(encryptSecret('same', context, KEY)).not.toBe(encryptSecret('same', context, KEY))
  })

  it('refuses to encrypt or decrypt without a key', () => {
    expect(() => encryptSecret('x', context, null)).toThrowError(IntegrationsKeyError)
    const stored = encryptSecret('x', context, KEY)
    expect(() => decryptSecret(stored, context, null)).toThrowError(/NUXT_INTEGRATIONS_KEY is not set/)
  })

  it('does not decrypt with another key, on another row, or after an edit', () => {
    const stored = encryptSecret('cm-live-key-ABCD1234', context, KEY)
    expect(() => decryptSecret(stored, context, Buffer.alloc(32, 8))).toThrowError(IntegrationsKeyError)
    expect(() => decryptSecret(stored, secretContext(10, 'chambermaster'), KEY)).toThrowError(IntegrationsKeyError)
    const parts = stored.split('.')
    // The first character: all six of its bits are data (the last one's low bits are padding and are ignored).
    parts[3] = parts[3]!.replace(/^./, (c) => (c === 'A' ? 'B' : 'A'))
    expect(() => decryptSecret(parts.join('.'), context, KEY)).toThrowError(IntegrationsKeyError)
    expect(() => decryptSecret('plain text someone typed in the Studio', context, KEY)).toThrowError(/Enter it again/)
  })

  it('reads the key from base64 or hex, null when unset, and rejects other lengths', () => {
    expect(integrationsKey(KEY.toString('base64'))?.equals(KEY)).toBe(true)
    expect(integrationsKey(KEY.toString('hex'))?.equals(KEY)).toBe(true)
    expect(integrationsKey('')).toBeNull()
    expect(integrationsKey(undefined)).toBeNull()
    expect(() => integrationsKey('too-short')).toThrowError(/32 bytes/)
  })

  it('shows the last four characters only, and nothing of a short key', () => {
    expect(secretLast4('cm-live-key-ABCD1234')).toBe('1234')
    expect(secretLast4('short')).toBeNull()
  })
})
