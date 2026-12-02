// Shapes the /api/manage routes return. Never a token, never another person's email unless the viewer is staff.
import type { ItemStatus, ManageKind, PortalRole } from '#shared/utils/manage'

export interface ManageReviewEntry {
  action: 'submitted' | 'approved' | 'returned' | 'unpublished' | 'archived'
  note: string | null
  at: string | null
}

export interface ManagePartnerLink {
  id: number
  name: string
  role: 'owner' | 'editor'
  logo: string | null
}

export interface ManageMe {
  id: string
  firstName: string | null
  role: PortalRole | null
  staff: boolean
  partners: ManagePartnerLink[]
}

export interface ManageListItem {
  kind: ManageKind
  id: string | number
  title: string
  status: ItemStatus
  updatedAt: string | null
  /** Events: the day it happens. */
  date: string | null
  partner: number | null
  /** Submitted by the viewer (as opposed to another of the partner's people). */
  mine: boolean
  /** The note from the last return, while the item is back in draft. */
  returnNote: string | null
}

export interface ManageItem {
  kind: ManageKind
  id: string | number
  status: ItemStatus
  partner: number | null
  mine: boolean
  title: string
  updatedAt: string | null
  /** Form values by Directus field name. Files are their current ids; rich text is as the form shows it. */
  values: Record<string, unknown>
  history: ManageReviewEntry[]
}

export interface ManageSaved {
  id: string | number
  status: string
}

export interface ManageUpload {
  id: string
  ticket: string
  kind: 'image' | 'audio'
}

export interface ManageServiceOption {
  id: string
  name: string
}

export interface ManagePartnerProfile {
  id: number
  status: string | null
  slug: string | null
  values: {
    partner: string
    description: string
    email: string | null
    phone: string | null
    website: string | null
    address: string | null
    address_two: string | null
    city: string | null
    state: string | null
    zip: string | null
    logo: string | null
    search_phrases: string[]
    services: string[]
  }
  serviceOptions: ManageServiceOption[]
  history: ManageReviewEntry[]
}

export interface ReviewQueueItem {
  kind: ManageKind
  id: string | number
  title: string
  status: ItemStatus
  updatedAt: string | null
  submitter: { id: string; name: string; email: string | null } | null
  partner: { id: number; name: string } | null
}

export interface ReviewDetail extends ReviewQueueItem {
  values: Record<string, unknown>
  history: (ManageReviewEntry & { by: string | null })[]
}

export interface PeopleLink {
  id: string
  user: { id: string; name: string; email: string | null }
  partner: { id: number; name: string }
  role: 'owner' | 'editor'
  status: 'active' | 'pending' | 'removed'
  portalRole: PortalRole | null
}

export interface PeopleResponse {
  links: PeopleLink[]
  partners: { id: number; name: string }[]
}

export interface PeopleLinkResult {
  /** linked: the account existed and is now linked. invited: no account yet; the join link was emailed (or not). */
  outcome: 'linked' | 'invited'
  emailed: boolean
  /** The join link, for staff to send by hand when email isn't configured. */
  joinUrl: string | null
}
