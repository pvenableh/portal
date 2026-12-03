import type { IntegrationProviderId } from '#shared/types/integrations'
import type { ManageImportSource } from '#shared/types/manage'
import type { ManageKind } from '#shared/utils/manage'
import { integrationProvider } from './providers'

// Imported events are read-only in /manage (docs/manage-upgrade-plan.md §8, "Review"). An event with a
// `source_integration` belongs to the connection's sync, the only writer of its fields and status: it is edited where
// it came from, and an edit here would be overwritten (and sent back to review) by the next sync. So the submitter
// routes refuse every change to one (edit, send for review, withdraw, reopen), for everyone, whoever submitted it.
// Staff review (approve, return, unpublish) is a different route and stays allowed. When a connection is removed its
// unpublished events are retired first and its published ones become ordinary events (integrations/manage.ts).

/** Only events are ever imported. */
export const importable = (kind: ManageKind) => kind === 'event'

export const IMPORTED_MESSAGE =
  'This event is imported from another calendar, so it can’t be changed here. Edit it where it came from: the next sync brings the change in.'

/** The connection behind an imported row (null when it can't be read: the row still counts as imported). */
export async function importSources(ids: (string | null | undefined)[]): Promise<Map<string, ManageImportSource>> {
  const wanted = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))]
  const out = new Map<string, ManageImportSource>()
  if (!wanted.length) return out
  // Read by the Portal Server account, the only one that may read partner_integrations. Provider and label only:
  // never its settings or its key.
  const rows = await serverRows<{ id: string; provider: string; label: string | null }>('partner_integrations', {
    fields: ['id', 'provider', 'label'],
    filter: { id: { _in: wanted } },
    limit: wanted.length,
  }).catch((err) => {
    console.warn('[manage] import sources not read:', directusError(err).status)
    return []
  })
  for (const row of rows) {
    out.set(String(row.id), {
      provider: row.provider as IntegrationProviderId,
      name: integrationProvider(row.provider)?.name ?? row.provider,
      label: row.label ?? null,
    })
  }
  return out
}

/** The `imported` and `importedFrom` fields of an item or list row. */
export function importFields(
  source: unknown,
  sources: Map<string, ManageImportSource>,
): { imported: boolean; importedFrom: ManageImportSource | null } {
  const id = typeof source === 'string' && source ? source : null
  return { imported: id !== null, importedFrom: id ? (sources.get(id) ?? null) : null }
}

/** 409 when the event is imported. Call after the ownership check, so a stranger still gets 404. */
export async function refuseImported(kind: ManageKind, id: string | number) {
  if (!importable(kind)) return
  const [row] = await serverRows<{ source_integration: string | null }>('events', {
    fields: ['source_integration'],
    filter: { id: { _eq: id } },
    limit: 1,
  }).catch((err) => directusFailed(err, 'open that'))
  if (row?.source_integration) {
    throw createError({ statusCode: 409, data: { reason: 'imported' }, message: IMPORTED_MESSAGE })
  }
}
