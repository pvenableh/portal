import { describe, expect, it } from 'vitest'
import { buildActor, canEditRow, partnerItemsFilter } from '../../shared/utils/manage'

// Contributors see and edit their partner's items whoever submitted them. Directus's own contributor rule doesn't
// allow that read with their token, so the server account reads them, scoped by these functions.

const ME = '11111111-1111-4111-8111-111111111111'
const COLLEAGUE = '22222222-2222-4222-8222-222222222222'
const active = { role: 'contributor' as const, status: 'active' }

describe('partner access', () => {
  it('a contributor sees and edits a colleague’s item of their partner', () => {
    const actor = buildActor(ME, active, [{ partner: 1, status: 'active' }])
    expect(partnerItemsFilter(actor, 'event', 1)).toEqual({ partner: { _eq: 1 } })
    expect(partnerItemsFilter(actor, 'opportunity', 1)).toEqual({ partners: { _some: { partners_id: { _eq: 1 } } } })
    expect(canEditRow(actor, { submitted_by: COLLEAGUE, partner: 1 })).toBe(true)
    expect(canEditRow(actor, { submitted_by: COLLEAGUE, partners: [1] })).toBe(true)
  })

  it('a contributor of partner A can’t see partner B’s items', () => {
    const actor = buildActor(ME, active, [{ partner: 1, status: 'active' }])
    for (const kind of ['event', 'story', 'podcast', 'promotion', 'opportunity'] as const)
      expect(partnerItemsFilter(actor, kind, 2)).toBeNull()
    expect(canEditRow(actor, { submitted_by: COLLEAGUE, partner: 2 })).toBe(false)
    expect(canEditRow(actor, { submitted_by: COLLEAGUE, partners: [2, 3] })).toBe(false)
  })

  it('business listings never belong to a partner', () => {
    const actor = buildActor(ME, active, [{ partner: 1, status: 'active' }])
    expect(partnerItemsFilter(actor, 'business', 1)).toBeNull()
  })

  it('an inactive or removed link gives no access', () => {
    for (const status of ['pending', 'removed', 'suspended', null]) {
      const actor = buildActor(ME, active, [{ partner: 1, status }])
      expect(actor.partners).toEqual([])
      expect(partnerItemsFilter(actor, 'event', 1)).toBeNull()
      expect(canEditRow(actor, { submitted_by: COLLEAGUE, partner: 1 })).toBe(false)
    }
  })

  it('a suspended or missing portal membership gives no partner access', () => {
    const links = [{ partner: 1, status: 'active' }]
    for (const membership of [{ role: 'contributor' as const, status: 'suspended' }, null]) {
      const actor = buildActor(ME, membership, links)
      expect(actor.role).toBeNull()
      expect(partnerItemsFilter(actor, 'event', 1)).toBeNull()
      expect(canEditRow(actor, { submitted_by: COLLEAGUE, partner: 1 })).toBe(false)
    }
    // A plain member with a stray link: no partner access either.
    expect(partnerItemsFilter(buildActor(ME, { role: 'member', status: 'active' }, links), 'event', 1)).toBeNull()
  })

  it('a member still edits only their own items', () => {
    const actor = buildActor(ME, { role: 'member', status: 'active' }, [])
    expect(canEditRow(actor, { submitted_by: ME, partner: 1 })).toBe(true)
    expect(canEditRow(actor, { submitted_by: COLLEAGUE, partner: 1 })).toBe(false)
  })

  it('ignores junk partner ids', () => {
    const actor = buildActor(ME, active, [
      { partner: '7', status: 'active' },
      { partner: null, status: 'active' },
      { partner: 'x', status: 'active' },
      { partner: 7, status: 'active' },
    ])
    expect(actor.partners).toEqual([7])
  })
})
