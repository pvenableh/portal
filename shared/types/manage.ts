// Shapes the /api/manage routes return. Never a token, never another person's email unless the viewer is staff.
import type { ItemStatus, ManageKind, PortalRole } from '#shared/utils/manage'
import type { IntegrationProviderId } from '#shared/types/integrations'

/** Where an imported event comes from: the connection's provider and label, never its settings or key. */
export interface ManageImportSource {
  provider: IntegrationProviderId
  /** The provider's name, e.g. "ChamberMaster / GrowthZone". */
  name: string
  label: string | null
}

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
  /** Portal admin: staff who also see /manage/activity. */
  admin: boolean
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
  /** Imported by a connection (events only): read-only here, edited where it came from. */
  imported: boolean
  /** The connection, when it could be read. */
  importedFrom: ManageImportSource | null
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
  /** Imported by a connection (events only): every change here is refused (409); show it read-only. */
  imported: boolean
  /** The connection, when it could be read. */
  importedFrom: ManageImportSource | null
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
  /** Who looks after the organization (active and pending links). */
  members: ManagePartnerMember[]
}

export interface ManagePartnerMember {
  id: string
  name: string
  /** Staff only. */
  email: string | null
  avatar: string | null
  role: 'owner' | 'editor'
  /** Invited, not accepted yet. */
  pending: boolean
}

export interface ReviewQueueItem {
  kind: ManageKind
  id: string | number
  title: string
  status: ItemStatus
  updatedAt: string | null
  submitter: { id: string; name: string; email: string | null; avatar?: string | null } | null
  partner: { id: number; name: string } | null
  /** Events imported by a connection: its id (the queue's "Calendar" chips), and what it is when it could be read. */
  source?: string | null
  importedFrom?: ManageImportSource | null
}

export interface ReviewDetail extends ReviewQueueItem {
  values: Record<string, unknown>
  history: (ManageReviewEntry & { by: string | null })[]
}

/** One item of a batch approval: approved, or why not. */
export interface ReviewBatchItemResult {
  kind: ManageKind
  id: string | number
  ok: boolean
  /** The new status when it worked. */
  status: 'published' | null
  /** HTTP-style code and a sentence when it didn't (404 gone, 409 changed, 429 over the review limit…). */
  code: number | null
  message: string | null
}

export interface ReviewBatchResult {
  approved: number
  failed: number
  results: ReviewBatchItemResult[]
}

export interface PeopleLink {
  id: string
  user: { id: string; name: string; email: string | null; avatar: string | null }
  partner: { id: number; name: string; logo: string | null }
  role: 'owner' | 'editor'
  status: 'active' | 'pending' | 'removed'
  portalRole: PortalRole | null
}

export interface PeopleResponse {
  links: PeopleLink[]
  /** Every organization, whatever its status (drafts too), by name. */
  partners: PeopleOrganization[]
  /** Everyone with a portal membership, linked to a partner or not. */
  accounts: PeopleAccount[]
}

export interface PeopleAccount {
  user: { id: string; name: string; email: string | null; avatar: string | null }
  portalRole: PortalRole | null
  status: 'active' | 'suspended' | null
  /** When they joined the portal. */
  since: string | null
  /** Partners they're actively linked to (or invited to: `pending`). Empty = not linked. */
  partners: { id: number; name: string; logo: string | null; pending: boolean }[]
}

export interface PeopleLinkResult {
  /** linked: the account existed and is now linked. invited: no account yet; the join link was emailed (or not). */
  outcome: 'linked' | 'invited'
  emailed: boolean
  /** The join link, for staff to send by hand when email isn't configured. */
  joinUrl: string | null
}

// ── Activity (admins) ──────────────────────────────────────────────────────────────────────────────────────────

export type ActivityAction =
  'submitted' | 'approved' | 'returned' | 'unpublished' | 'archived' | 'profile_edited' | 'linked' | 'unlinked'

export const ACTIVITY_ACTIONS: readonly ActivityAction[] = [
  'submitted',
  'approved',
  'returned',
  'unpublished',
  'archived',
  'profile_edited',
  'linked',
  'unlinked',
]

export interface ActivityEntry {
  /** Unique across sources: `review:<id>` or `link:<id>`. */
  id: string
  action: ActivityAction
  at: string | null
  /** Who did it (null: a removed account or the system). */
  by: { id: string; name: string; email: string | null; avatar?: string | null } | null
  /** What it happened to. `kind` is a ManageKind, 'partner' (a profile or a person's link) or null when unknown. */
  target: { kind: ManageKind | 'partner' | null; id: string; title: string; href: string | null; logo?: string | null }
  /** For a link: the person linked or unlinked. */
  subject: { id: string; name: string; avatar?: string | null } | null
  note: string | null
}

export interface ActivityResponse {
  entries: ActivityEntry[]
  /** Counts over the last 30 days, by action, across everything (not just this page). */
  last30: Partial<Record<ActivityAction, number>>
  /** Items in review right now. */
  waiting: number
  /** Pass as `before` for the next (older) page; null at the end. */
  next: string | null
}

export interface PeopleOrganization {
  id: number
  name: string
  logo: string | null
  status: 'published' | 'draft' | 'archived' | null
  /** For the public page, when it's published. */
  slug: string | null
}
