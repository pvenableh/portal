// Partner integrations (docs/manage-upgrade-plan.md §8): the collection that holds an organization's connections to
// ChamberMaster or a calendar feed, the field that marks an event as imported, and who may touch them.
// Run after portal-schema.mjs and portal-access.mjs have been applied (it needs the `portal` folder, `partners` and the
// "Portal Server" policy). Declarative and idempotent: only what is missing is created; nothing is dropped, renamed or
// retyped, and an existing permission row is never edited.
//
//   DIRECTUS_TOKEN=… node scripts/directus/portal-integrations.mjs              (dry-run: prints the diff, GET only)
//   DIRECTUS_ADMIN_TOKEN=… node scripts/directus/portal-integrations.mjs --apply
//
// What it adds:
// - Collection `partner_integrations` in the `portal` folder: partner, provider, label, config (JSON), secret (text,
//   written encrypted by the portal: AES-256-GCM with NUXT_INTEGRATIONS_KEY, so the Studio shows ciphertext), status
//   (active | paused | error), auto_publish (schema only: the portal does not read it, every import goes through
//   review), last_sync_at, last_sync_count, last_error, failures (failed syncs in a row; not in the plan's field list,
//   needed for "three in a row"), created_by, date_created, date_updated.
// - Field `events.source_integration` (uuid → partner_integrations, nullable, indexed, ON DELETE SET NULL, no alias on
//   partner_integrations): null for hand-made events. With `events.foreign_key` it is the import's upsert key.
// - Permissions on `partner_integrations` for the "Portal Server" policy only: create, read, update, delete. No member,
//   contributor, moderator or admin policy is given anything on it, and the script reports any policy that has.
//
// The same two rules as portal-schema.mjs keep it safe for Insider and Summit: no alias field on an existing
// collection (so no `fields=*` read of `events` starts failing), and the new field on `events` is nullable with no
// default (so no existing row changes and no insert by another app starts failing).
//
// Rollback (by hand, in the Studio): delete `events.source_integration` (drops its relation and column; empty until the
// portal's first import), then delete the `partner_integrations` collection (its permissions go with it).

import { api, write, same, note, section, summary, assertAdmin, q, json, PORTAL_POLICY_NAMES } from './lib.mjs'

// ── field builders (same shapes as portal-schema.mjs) ────────────────────────
const choices = (list) => list.map((v) => (typeof v === 'string' ? { text: v.replace(/_/g, ' '), value: v } : v))
const uuidPk = () => ({
  field: 'id',
  type: 'uuid',
  meta: { hidden: true, readonly: true, interface: 'input', special: ['uuid'] },
  schema: { is_primary_key: true, length: 36, has_auto_increment: false },
})
const f = (field, type, meta = {}, schema = {}) => ({ field, type, meta: { width: 'full', ...meta }, schema })
const str = (field, meta = {}, schema = {}) => f(field, 'string', { interface: 'input', ...meta }, schema)
const text = (field, meta = {}) => f(field, 'text', { interface: 'input-multiline', ...meta })
const bool = (field, def = false, meta = {}) =>
  f(field, 'boolean', { interface: 'boolean', special: ['cast-boolean'], width: 'half', ...meta }, { default_value: def })
const int = (field, def = null, meta = {}) => f(field, 'integer', { interface: 'input', width: 'half', ...meta }, def === null ? {} : { default_value: def })
const ts = (field, meta = {}) => f(field, 'timestamp', { interface: 'datetime', width: 'half', ...meta })
const choice = (field, list, def, meta = {}, schema = {}) =>
  f(
    field,
    'string',
    { interface: 'select-dropdown', display: 'labels', width: 'half', options: { choices: choices(list) }, ...meta },
    { ...(def === undefined ? {} : { default_value: def }), ...schema },
  )
const dateCreated = () => f('date_created', 'timestamp', { special: ['date-created'], interface: 'datetime', readonly: true, hidden: true, width: 'half' })
const dateUpdated = () => f('date_updated', 'timestamp', { special: ['date-updated'], interface: 'datetime', readonly: true, hidden: true, width: 'half' })
/** m2o: field + relation, never an alias on the related side. `type` follows the related PK. */
const m2o = (field, related, onDelete = 'SET NULL', { type = 'uuid', note, template, ...meta } = {}, schema = {}) => ({
  ...f(field, type, { interface: 'select-dropdown-m2o', special: ['m2o'], note, options: template ? { template } : undefined, ...meta }, schema),
  relation: { related, onDelete },
})

// ── the model ────────────────────────────────────────────────────────────────
const GROUP = 'portal'
const COLLECTION = 'partner_integrations'
const PORTAL_WRITES = 'Written by the portal server (so-tier.com/manage); don\'t edit by hand.'

const DEF = {
  collection: COLLECTION,
  meta: {
    group: GROUP,
    icon: 'sync_alt',
    note: 'Portal: an organization\'s connection to ChamberMaster or a calendar feed. Its events are imported for review. Managed in so-tier.com/manage by the organization\'s owner and portal staff.',
    display_template: '{{partner.partner}} · {{provider}} · {{status}}',
  },
  fields: [
    uuidPk(),
    m2o('partner', 'partners', 'CASCADE', { type: 'integer', template: '{{partner}}', width: 'half', readonly: true }, { is_nullable: false, is_indexed: true }),
    choice('provider', [{ text: 'ChamberMaster / GrowthZone', value: 'chambermaster' }, { text: 'Calendar feed (iCal)', value: 'ical' }], undefined, { readonly: true }, { is_nullable: false }),
    str('label', { note: 'What the organization calls this connection. Optional.' }),
    f('config', 'json', { interface: 'input-code', options: { language: 'json' }, special: ['cast-json'], readonly: true, note: `The provider's settings: an association id, or a feed address. ${PORTAL_WRITES}` }),
    text('secret', { hidden: true, readonly: true, note: `The provider's API key, encrypted by the portal (AES-256-GCM, key in the portal's NUXT_INTEGRATIONS_KEY). This is ciphertext: it can't be read or typed here. ${PORTAL_WRITES}` }),
    choice('status', ['active', 'paused', 'error'], 'active', { note: 'active: synced on the schedule. paused: kept, not synced. error: three syncs in a row failed; resume it in /manage.' }, { is_nullable: false }),
    bool('auto_publish', false, { note: 'Not used: every imported event goes through review. Kept for a later decision (manage-upgrade-plan §9.2).' }),
    ts('last_sync_at', { readonly: true }),
    int('last_sync_count', null, { readonly: true, note: 'Upcoming events in the feed at the last successful sync.' }),
    text('last_error', { readonly: true, note: 'Why the last sync failed, in words. Empty after a good one.' }),
    int('failures', 0, { readonly: true, note: 'Failed syncs in a row. Three set status to error.' }),
    m2o('created_by', 'directus_users', 'SET NULL', { template: '{{first_name}} {{last_name}}', width: 'half', readonly: true, note: 'Who connected it. Imported events are submitted in this person\'s name.' }),
    dateCreated(),
    dateUpdated(),
  ],
}

const SOURCE_FIELD = m2o(
  'source_integration',
  COLLECTION,
  'SET NULL',
  {
    template: '{{provider}} · {{label}}',
    width: 'half',
    readonly: true,
    note: 'Portal: the connection this event was imported from (empty for hand-made events). With foreign_key it is the import\'s upsert key. Set by the portal server.',
  },
  { is_indexed: true },
)

// The only policy that may touch the collection, and what it may do.
const SERVER_ACTIONS = ['create', 'read', 'update', 'delete']

// ── read the live schema ─────────────────────────────────────────────────────
const existingCollections = new Map((await api('GET', '/collections')).map((c) => [c.collection, c]))
const existingRelations = (await api('GET', '/relations')).map((r) => ({ collection: r.collection, field: r.field, related: r.related_collection }))
const hasRelation = (c, fld) => existingRelations.some((r) => r.collection === c && r.field === fld)
const fieldCache = new Map()
async function fieldsOf(c) {
  if (!existingCollections.has(c)) return new Map()
  if (!fieldCache.has(c)) fieldCache.set(c, new Map((await api('GET', `/fields/${c}`)).map((x) => [x.field, x])))
  return fieldCache.get(c)
}

await assertAdmin()

// What the model relies on: stop before writing anything if the instance isn't as expected.
if (!existingCollections.get(GROUP) || existingCollections.get(GROUP).schema) {
  console.error(`Expected a Studio folder "${GROUP}". Nothing was written.`)
  process.exit(1)
}
for (const c of ['partners', 'events']) {
  if (!existingCollections.get(c)?.schema) {
    console.error(`Expected a collection "${c}". Nothing was written.`)
    process.exit(1)
  }
}
const partnerPk = (await fieldsOf('partners')).get('id')
if (partnerPk?.type !== 'integer') {
  console.error(`Expected partners.id to be integer, found ${partnerPk?.type}. The model needs revisiting; nothing was written.`)
  process.exit(1)
}

// ── helpers (as portal-schema.mjs) ───────────────────────────────────────────
function describe(spec) {
  const bits = [spec.type]
  if (spec.relation) bits.push(`→ ${spec.relation.related}`)
  if (spec.schema?.default_value !== undefined) bits.push(`default ${JSON.stringify(spec.schema.default_value)}`)
  if (spec.schema?.is_nullable === false) bits.push('required')
  if (spec.schema?.is_indexed) bits.push('indexed')
  if (spec.meta?.hidden) bits.push('hidden in the Studio')
  const ch = spec.meta?.options?.choices
  if (ch) bits.push(`[${ch.map((x) => x.value).join('|')}]`)
  return bits.join(', ')
}

async function ensureRelation(c, fld, related, onDelete) {
  if (hasRelation(c, fld)) return same(`relation ${c}.${fld} → ${related}`)
  await write('add', `relation ${c}.${fld} → ${related} (on delete ${onDelete}, no alias on ${related})`, 'POST', '/relations', {
    collection: c,
    field: fld,
    related_collection: related,
    schema: { on_delete: onDelete },
    meta: { one_field: null, one_deselect_action: 'nullify', sort_field: null },
  })
  existingRelations.push({ collection: c, field: fld, related })
}

async function ensureField(c, spec) {
  const { relation, ...field } = spec
  const have = await fieldsOf(c)
  if (have.has(field.field)) {
    const live = have.get(field.field)
    if (live.type !== field.type) note(`${c}.${field.field} exists as ${live.type}, the model wants ${field.type}: left as it is (never retyped)`)
    else same(`field ${c}.${field.field}`)
  } else {
    if (field.type === 'alias') throw new Error(`refusing to add alias ${c}.${field.field}`)
    await write('add', `field ${c}.${field.field} (${describe(spec)})`, 'POST', `/fields/${c}`, field)
    have.set(field.field, field)
  }
  if (relation) await ensureRelation(c, field.field, relation.related, relation.onDelete)
}

// ── apply: collection ────────────────────────────────────────────────────────
section(`Collection ${COLLECTION} (new, in the "${GROUP}" folder)`)
if (existingCollections.has(COLLECTION)) {
  if (!existingCollections.get(COLLECTION).schema) throw new Error(`${COLLECTION} exists as a folder, not a table`)
  same(`collection ${COLLECTION}`)
} else {
  const [pkField] = DEF.fields
  await write('add', `collection ${COLLECTION}`, 'POST', '/collections', {
    collection: COLLECTION,
    meta: { collection: COLLECTION, accountability: 'all', ...DEF.meta },
    schema: {},
    fields: [pkField],
  })
  existingCollections.set(COLLECTION, { collection: COLLECTION, schema: {}, meta: DEF.meta })
  fieldCache.set(COLLECTION, new Map([[pkField.field, pkField]]))
}
for (const spec of DEF.fields.slice(1)) await ensureField(COLLECTION, spec)

// ── apply: the field on events ───────────────────────────────────────────────
section('Field on events (nullable, no default, no alias)')
await ensureField('events', SOURCE_FIELD)

// ── apply: permissions ───────────────────────────────────────────────────────
section(`Permissions: ${PORTAL_POLICY_NAMES.server} only`)
const [serverPolicy] = await api('GET', `/policies?limit=1&fields=id,name,admin_access&filter=${q({ name: { _eq: PORTAL_POLICY_NAMES.server } })}`)
if (!serverPolicy) {
  console.error(`Policy "${PORTAL_POLICY_NAMES.server}" is missing (portal-access.mjs creates it). Nothing more was written.`)
  process.exit(1)
}
const livePerms = await api('GET', `/permissions?limit=-1&fields=id,policy,collection,action,permissions,validation,fields&filter=${q({ collection: { _eq: COLLECTION } })}`)
for (const action of SERVER_ACTIONS) {
  const found = livePerms.find((p) => p.policy === serverPolicy.id && p.action === action)
  if (found) {
    const open = !found.permissions || !Object.keys(found.permissions).length
    const allFields = json([...(found.fields ?? [])]) === json(['*'])
    if (!open || found.validation || !allFields) note(`${COLLECTION}.${action} exists and differs from the definition: left as it is (edit by hand if intended)`)
    else same(`${COLLECTION}.${action}`)
    continue
  }
  await write('add', `${COLLECTION}.${action}: all rows; fields *`, 'POST', '/permissions', {
    policy: serverPolicy.id,
    collection: COLLECTION,
    action,
    permissions: action === 'create' ? null : {},
    fields: ['*'],
  })
}

// ── checks: facts the plan and the sync code rely on, printed for the reviewer ─
section('Checks')

// Nobody else may reach the collection (administrators always can; they see ciphertext in `secret`).
const others = livePerms.filter((p) => p.policy !== serverPolicy.id)
if (others.length) {
  const names = new Map((await api('GET', `/policies?limit=-1&fields=id,name`)).map((p) => [p.id, p.name]))
  for (const p of others) note(`policy "${names.get(p.policy) ?? p.policy}" has ${p.action} on ${COLLECTION}: remove it by hand, only ${PORTAL_POLICY_NAMES.server} should`)
} else note(`no other policy has a permission on ${COLLECTION} (administrators can still open it and see ciphertext in secret)`)

// Who reads events with `*` will see the new field as a bare id.
const eventReads = await api('GET', `/permissions?limit=-1&fields=policy.name,fields&filter=${q({ collection: { _eq: 'events' }, action: { _eq: 'read' } })}`)
const star = eventReads.filter((p) => (p.fields ?? []).includes('*')).map((p) => p.policy?.name ?? 'Public')
note(`policies that read events with fields * (they will see source_integration as an opaque id): ${star.length ? star.join(', ') : 'none'}`)

// The Portal Server rules the import writes under.
const serverEvents = await api('GET', `/permissions?limit=-1&fields=action,fields,validation&filter=${q({ collection: { _eq: 'events' }, policy: { _eq: serverPolicy.id } })}`)
for (const action of ['create', 'update']) {
  const p = serverEvents.find((x) => x.action === action)
  if (!p) note(`${PORTAL_POLICY_NAMES.server} has no events.${action}: the import can't write events`)
  else note(`${PORTAL_POLICY_NAMES.server} events.${action}: fields ${(p.fields ?? []).join(',')}; validation ${json(p.validation ?? null)}`)
}

// The event fields the import writes, and their types.
const ev = await fieldsOf('events')
for (const name of ['foreign_key', 'status', 'title', 'date', 'time', 'start', 'end', 'url', 'partner', 'submitted_by', 'description', 'location', 'admission', 'link', 'registration_url', 'contact', 'contact_email']) {
  const fld = ev.get(name)
  if (!fld) note(`events.${name} is MISSING: the import writes it`)
  else note(`events.${name}: ${fld.type}${fld.schema?.max_length ? `(${fld.schema.max_length})` : ''}${fld.schema?.is_nullable === false ? ', required' : ''}${fld.schema?.is_unique ? ', unique' : ''}`)
}
const statusChoices = (ev.get('status')?.meta?.options?.choices ?? []).map((x) => x.value)
note(`events.status choices: ${statusChoices.join('|') || 'none listed'}`)

// Events that already carry a foreign_key (an earlier import): they have no source_integration, so the first sync of
// the same feed would add them again beside the old rows.
const withKey = (await api('GET', `/items/events?aggregate[count]=*&filter=${q({ _and: [{ foreign_key: { _nnull: true } }, { foreign_key: { _nempty: true } }] })}`))?.[0]?.count
note(`events that already have a foreign_key: ${withKey}`)

// partner_members.role decides who may manage a connection.
const role = (await fieldsOf('partner_members')).get('role')
note(`partner_members.role choices: ${(role?.meta?.options?.choices ?? []).map((x) => x.value).join('|') || 'field not found'}`)

// Imported events arrive as in_review, which is what the review email Flow listens for.
const flows = (await api('GET', `/flows?limit=-1&fields=name,status,trigger&filter=${q({ name: { _contains: 'review' } })}`, undefined, { allow404: true })) ?? []
if (!flows.length) note('no Flow with "review" in its name was readable')
for (const flow of flows) note(`Flow "${flow.name}": ${flow.status} (${flow.trigger}). If it emails on every event that enters review, a first import sends one email per event`)

summary('portal-integrations')
