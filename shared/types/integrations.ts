// Shapes the /api/manage/partners/<id>/integrations routes return (docs/manage-upgrade-plan.md §8). Never a secret:
// a stored key shows as its last four characters only, and only to people who may manage the connection.

export type IntegrationProviderId = 'chambermaster' | 'ical'
export type IntegrationStatus = 'active' | 'paused' | 'error'

/** One input the connection form asks for. `secret` fields are write-only. */
export interface IntegrationField {
  key: string
  label: string
  kind: 'text' | 'number' | 'url' | 'secret'
  required: boolean
  hint?: string
  placeholder?: string
}

export interface IntegrationProviderInfo {
  id: IntegrationProviderId
  name: string
  description: string
  fields: IntegrationField[]
  needsSecret: boolean
}

export interface ManageIntegration {
  id: string
  provider: IntegrationProviderId
  providerName: string
  label: string | null
  status: IntegrationStatus
  lastSyncAt: string | null
  /** Events in the feed at the last successful sync. */
  lastSyncCount: number | null
  lastError: string | null
  /** Only for people who may manage the connection (owners and staff); absent for editors. */
  config?: Record<string, string | number>
  /** Whether a key is stored, and its last four characters (null when it can't be read with the current key). */
  hasSecret?: boolean
  secretLast4?: string | null
}

export interface ManageIntegrationList {
  partner: number
  /** Owners and portal staff: add, test, pause, resume, replace the key, remove, sync now. Editors: false. */
  canManage: boolean
  /** False when NUXT_INTEGRATIONS_KEY isn't set: connections that need a key can't be saved. */
  secretsReady: boolean
  /** What can be connected (empty for editors). */
  providers: IntegrationProviderInfo[]
  items: ManageIntegration[]
}

export interface IntegrationTestResult {
  ok: boolean
  /** Upcoming events found. */
  count: number
  sample: { title: string; date: string }[]
  /** Why it failed, in words for the person. Null when ok. */
  message: string | null
}

export interface IntegrationSyncResult {
  id: string
  ok: boolean
  /** Upcoming events in the feed. */
  fetched: number
  created: number
  updated: number
  retired: number
  unchanged: number
  status: IntegrationStatus
  error: string | null
}

export interface IntegrationSyncSummary {
  ran: number
  ok: number
  failed: number
  results: IntegrationSyncResult[]
}
