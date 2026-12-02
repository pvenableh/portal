// Portal upgrade, step 1: collections and fields (docs/upgrade-plan.md §5; data model in docs/directus/portal-schema.md).
// Declarative and idempotent: only what is missing is created. Nothing is dropped, renamed or retyped.
//
//   DIRECTUS_TOKEN=… node scripts/directus/portal-schema.mjs              (dry-run: prints the diff, GET only)
//   DIRECTUS_ADMIN_TOKEN=… node scripts/directus/portal-schema.mjs --apply
//
// What it adds:
// - New collections in the `portal` folder: partners_services (junction), partner_members, journeys, podcast_shows,
//   podcast_episodes, promotions, search_misses, portal_reviews, and the portal_globals singleton.
// - New fields on existing collections: partner_categories (description, icon, need, search_phrases), partners
//   (search_phrases), news (partner), and submitted_by on events, news, businesses and development_opportunities.
// - One metadata change on existing fields: the `in_review` choice in the status dropdown of events, news, businesses
//   and development_opportunities (the column is a string; existing values and choices stay as they are).
//
// Two rules keep it safe for Insider and Summit (the reasons are in the doc, "Risks"):
// 1. No alias (o2m / m2m) field is added to an existing collection. Directus 12 expands an alias inside `fields=*`
//    and refuses the whole read when the reader can't see the related collection, so `partners.services` would break
//    every `partners?fields=*` read by Public, the legacy `User` policy and Insider Server. Relations into existing
//    collections are created with no alias on their side; the portal reads them from the junction side.
// 2. New fields on existing collections are nullable with no default, so no existing row changes and no insert by
//    another app starts failing.

import { api, write, same, note, section, summary, assertAdmin, q } from './lib.mjs'

// ── field builders (same shapes as insider/scripts/directus/schema.mjs) ─────────
const choices = (list) => list.map((v) => (typeof v === 'string' ? { text: v.replace(/_/g, ' '), value: v } : v))

const uuidPk = () => ({
  field: 'id',
  type: 'uuid',
  meta: { hidden: true, readonly: true, interface: 'input', special: ['uuid'] },
  schema: { is_primary_key: true, length: 36, has_auto_increment: false },
})
const intPk = () => ({
  field: 'id',
  type: 'integer',
  meta: { hidden: true, interface: 'input', readonly: true },
  schema: { is_primary_key: true, has_auto_increment: true },
})
const f = (field, type, meta = {}, schema = {}) => ({ field, type, meta: { width: 'full', ...meta }, schema })
const str = (field, meta = {}, schema = {}) => f(field, 'string', { interface: 'input', ...meta }, schema)
const text = (field, meta = {}) => f(field, 'text', { interface: 'input-multiline', ...meta })
const rich = (field, meta = {}) => f(field, 'text', { interface: 'input-rich-text-html', ...meta })
const bool = (field, def = false, meta = {}) =>
  f(field, 'boolean', { interface: 'boolean', special: ['cast-boolean'], width: 'half', ...meta }, { default_value: def })
const int = (field, def = null, meta = {}) => f(field, 'integer', { interface: 'input', width: 'half', ...meta }, def === null ? {} : { default_value: def })
const tags = (field, meta = {}) => f(field, 'json', { interface: 'tags', special: ['cast-json'], ...meta })
const ts = (field, meta = {}) => f(field, 'timestamp', { interface: 'datetime', width: 'half', ...meta })
const date = (field, meta = {}) => f(field, 'date', { interface: 'datetime', width: 'half', ...meta })
const choice = (field, list, def, meta = {}, schema = {}) =>
  f(
    field,
    'string',
    { interface: 'select-dropdown', display: 'labels', width: 'half', options: { choices: choices(list) }, ...meta },
    { ...(def === undefined ? {} : { default_value: def }), ...schema },
  )
const uniqueKey = (note) => str('unique_key', { hidden: true, readonly: true, note }, { is_unique: true, is_nullable: false })
// The slug interface the older portal collections use (events.url, news.url): fills from the title on create/update.
const wpslug = (field = 'slug', template = '{{title}}') =>
  str(field, { interface: 'extension-wpslug', options: { template, update: ['create', 'update'] } }, { is_unique: true })
const sort = () => int('sort', null, { hidden: true })
const userCreated = () => f('user_created', 'uuid', { special: ['user-created'], interface: 'select-dropdown-m2o', readonly: true, hidden: true, width: 'half', options: { template: '{{first_name}} {{last_name}}' } })
const dateCreated = () => f('date_created', 'timestamp', { special: ['date-created'], interface: 'datetime', readonly: true, hidden: true, width: 'half' })
const userUpdated = () => f('user_updated', 'uuid', { special: ['user-updated'], interface: 'select-dropdown-m2o', readonly: true, hidden: true, width: 'half', options: { template: '{{first_name}} {{last_name}}' } })
const dateUpdated = () => f('date_updated', 'timestamp', { special: ['date-updated'], interface: 'datetime', readonly: true, hidden: true, width: 'half' })
const stamps = () => [userCreated(), dateCreated(), userUpdated(), dateUpdated()]
const STAMP_RELATIONS = [['user_created', 'directus_users'], ['user_updated', 'directus_users']]

/** m2o: field + relation (no alias on the related side, see rule 1). `type` follows the related PK. */
const m2o = (field, related, onDelete = 'SET NULL', { type = 'uuid', note, template, ...meta } = {}, schema = {}) => ({
  ...f(
    field,
    type,
    {
      interface: related === 'directus_files' ? 'file-image' : 'select-dropdown-m2o',
      special: related === 'directus_files' ? ['file'] : ['m2o'],
      note,
      options: template ? { template } : undefined,
      ...meta,
    },
    schema,
  ),
  relation: { related, onDelete },
})
const USER_TPL = '{{first_name}} {{last_name}}'
const PARTNER = (meta = {}) => m2o('partner', 'partners', 'SET NULL', { type: 'integer', template: '{{partner}}', width: 'half', ...meta }, { is_indexed: true })
const SUBMITTED_BY = () =>
  m2o('submitted_by', 'directus_users', 'SET NULL', {
    template: USER_TPL,
    width: 'half',
    readonly: true,
    note: 'Portal: the signed-in person who submitted this through so-tier.com/manage. Set by the portal server; used to list and edit their own submissions.',
  }, { is_indexed: true })

// Review statuses (doc: "Review statuses"). Existing collections keep their own list plus `in_review`.
const REVIEW = ['draft', 'in_review', 'published', 'archived']
const reviewStatus = () =>
  choice('status', [{ text: '$t:draft', value: 'draft' }, { text: 'In review', value: 'in_review' }, { text: '$t:published', value: 'published' }, { text: '$t:archived', value: 'archived' }], 'draft', { width: 'full', note: 'draft → in_review (submitted) → published (staff only) → archived. Returned items go back to draft.' }, { is_nullable: false })
const staffStatus = () =>
  choice('status', [{ text: '$t:published', value: 'published' }, { text: '$t:draft', value: 'draft' }, { text: '$t:archived', value: 'archived' }], 'draft', { width: 'full' }, { is_nullable: false })
const archiving = { archive_field: 'status', archive_value: 'archived', unarchive_value: 'draft' }

// ── collections ──────────────────────────────────────────────────────────────
const GROUP = 'portal' // the existing Studio folder that holds partners, events, news, businesses…

const COLLECTIONS = [
  {
    collection: 'partners_services',
    meta: { group: GROUP, icon: 'join_inner', note: 'Portal: which services (partner_categories) each partner offers. Replaces partners.service_one…service_four, which stay until cutover.', display_template: '{{partners_id.partner}} · {{partner_categories_id.name}}', sort_field: 'sort' },
    fields: [
      intPk(),
      uniqueKey('"<partner id>:<category id>" — one row per partner and service. Written by the back-fill and the portal server.'),
      m2o('partners_id', 'partners', 'CASCADE', { type: 'integer', template: '{{partner}}', width: 'half' }, { is_nullable: false, is_indexed: true }),
      m2o('partner_categories_id', 'partner_categories', 'CASCADE', { template: '{{name}}', width: 'half' }, { is_nullable: false, is_indexed: true }),
      sort(),
      dateCreated(),
    ],
    junction: { left: 'partners_id', right: 'partner_categories_id' },
  },
  {
    collection: 'partner_members',
    meta: { group: GROUP, icon: 'badge', note: 'Portal: who may manage which partner organization in so-tier.com/manage. Written by the portal server when staff link someone to a partner.', display_template: '{{user.first_name}} {{user.last_name}} · {{partner.partner}} · {{role}}' },
    fields: [
      uuidPk(),
      uniqueKey('"<user id>:<partner id>" — one row per person and partner.'),
      m2o('user', 'directus_users', 'CASCADE', { template: USER_TPL, width: 'half' }, { is_nullable: false, is_indexed: true }),
      m2o('partner', 'partners', 'CASCADE', { type: 'integer', template: '{{partner}}', width: 'half' }, { is_nullable: false, is_indexed: true }),
      choice('role', ['owner', 'editor'], 'editor', { note: 'owner: can also add and remove the partner\'s other people (through staff in v1). editor: edits the profile and content.' }, { is_nullable: false }),
      choice('status', ['active', 'pending', 'removed'], 'pending', { note: 'pending: invited, not accepted yet. Only active rows grant anything.' }, { is_nullable: false }),
      m2o('invited_by', 'directus_users', 'SET NULL', { template: USER_TPL, width: 'half', readonly: true }),
      dateCreated(),
      dateUpdated(),
    ],
  },
  {
    collection: 'journeys',
    meta: { group: GROUP, icon: 'signpost', note: 'Portal: the home page questions ("How can we help you explore the Southern Tier?"). Staff-edited.', display_template: '{{question}}', sort_field: 'sort', ...archiving },
    fields: [
      uuidPk(),
      staffStatus(),
      sort(),
      str('question', { note: 'In the visitor\'s voice, e.g. "I want to grow my business".' }, { is_nullable: false }),
      text('description', { note: 'One line under the question.' }),
      str('icon', { interface: 'select-icon', width: 'half' }),
      tags('search_phrases', { note: 'Other ways people ask this. Feeds the question-based search.' }),
      str('destination', { width: 'half', note: 'Where the tile goes: a path on the site (/partners?need=site-selection) or a full URL.' }, { is_nullable: false }),
      str('next_step_label', { width: 'half', note: 'The call to action at the end of the destination page.' }),
      str('next_step_url', { width: 'half' }),
      ...stamps(),
    ],
  },
  {
    collection: 'podcast_shows',
    meta: { group: GROUP, icon: 'podcasts', note: 'Portal: podcast series uploaded on this instance (partner podcasts). Rebuilding So-Tier episodes stay on the ST8 website\'s Directus.', display_template: '{{title}}', sort_field: 'sort', ...archiving },
    fields: [
      uuidPk(),
      reviewStatus(),
      sort(),
      str('title', {}, { is_nullable: false }),
      wpslug(),
      text('description'),
      m2o('cover', 'directus_files', 'SET NULL', { width: 'half' }),
      PARTNER(),
      SUBMITTED_BY(),
      ...stamps(),
      f('episodes', 'alias', { special: ['o2m'], interface: 'list-o2m', options: { template: '{{title}}' } }),
    ],
  },
  {
    collection: 'podcast_episodes',
    meta: { group: GROUP, icon: 'mic', note: 'Portal: podcast episodes. An MP3 upload or a YouTube/Spotify embed, with an optional transcript.', display_template: '{{title}}', sort_field: 'sort', ...archiving },
    fields: [
      uuidPk(),
      reviewStatus(),
      sort(),
      m2o('show', 'podcast_shows', 'SET NULL', { template: '{{title}}', width: 'half', oneField: 'episodes' }, { is_indexed: true }),
      str('title', {}, { is_nullable: false }),
      wpslug(),
      text('summary'),
      m2o('audio', 'directus_files', 'SET NULL', { interface: 'file', width: 'half', note: 'MP3 upload. Leave empty for an embed.' }),
      str('embed_url', { width: 'half', note: 'YouTube or Spotify link, used when there is no MP3.' }),
      int('duration_seconds'),
      date('published_on'),
      m2o('image', 'directus_files', 'SET NULL', { width: 'half' }),
      rich('transcript'),
      tags('search_phrases'),
      PARTNER(),
      SUBMITTED_BY(),
      ...stamps(),
    ],
  },
  {
    collection: 'promotions',
    meta: { group: GROUP, icon: 'campaign', note: 'Portal: featured spots on Discover for chambers, small businesses and media partners. Submitted by partners, approved by staff.', display_template: '{{title}} · {{placement}}', sort_field: 'sort', ...archiving },
    fields: [
      uuidPk(),
      reviewStatus(),
      sort(),
      PARTNER(),
      choice('kind', ['chamber', 'small_business', 'media_partner', 'other'], 'other'),
      str('title', {}, { is_nullable: false }),
      text('blurb'),
      m2o('image', 'directus_files', 'SET NULL', { width: 'half' }),
      str('link_url', { width: 'half' }),
      str('link_label', { width: 'half' }),
      choice('placement', ['discover_featured', 'discover_spotlight'], 'discover_featured'),
      date('starts_on'),
      date('ends_on'),
      SUBMITTED_BY(),
      ...stamps(),
    ],
  },
  {
    collection: 'search_misses',
    meta: { group: GROUP, icon: 'search_off', note: 'Portal: searches that found nothing, counted, so staff can add search phrases. Written by the portal server.', display_template: '{{query}} ({{count}})' },
    fields: [
      uuidPk(),
      uniqueKey('The normalised query (lower case, single spaces). One row per query.'),
      str('query', { note: 'As first typed (trimmed, at most 200 characters).' }, { max_length: 200, is_nullable: false }),
      int('count', 1),
      ts('first_seen'),
      ts('last_seen'),
      bool('resolved', false, { note: 'Tick once a phrase covers it.' }),
      text('staff_note'),
      dateCreated(),
    ],
  },
  {
    collection: 'portal_reviews',
    meta: { group: GROUP, icon: 'fact_check', note: 'Portal: the review trail. One row per submit, approve, return, unpublish or archive, with the note sent back to the submitter. Written by the portal server.', display_template: '{{action}} · {{target_collection}} {{target_item}}' },
    fields: [
      uuidPk(),
      str('target_collection', { width: 'half' }, { is_indexed: true, is_nullable: false }),
      str('target_item', { width: 'half', note: 'Primary key of the item (as text).' }, { is_indexed: true, is_nullable: false }),
      choice('action', ['submitted', 'approved', 'returned', 'unpublished', 'archived'], undefined, {}, { is_nullable: false }),
      text('note', { note: 'Shown to the submitter for a return.' }),
      m2o('by', 'directus_users', 'SET NULL', { template: USER_TPL, width: 'half' }),
      dateCreated(),
    ],
  },
  {
    collection: 'portal_globals',
    singleton: true,
    meta: { group: GROUP, icon: 'tune', note: 'Portal: site-wide switches.', singleton: true },
    fields: [
      intPk(),
      bool('ask_ai_enabled', false, { note: 'Show the "Ask SO-TIER" AI answer above search results. Off = search still works.' }),
      tags('review_notify_emails', { note: 'Extra addresses the review email goes to, besides portal moderators and admins.' }),
      userUpdated(),
      dateUpdated(),
    ],
  },
]

// New fields on collections that already exist. Nullable, no default, no alias (rules 1 and 2 above).
const EXTRA_FIELDS = {
  partner_categories: [
    text('description', { note: 'Portal: what this service means, for the partner finder.' }),
    str('icon', { interface: 'select-icon', width: 'half' }),
    str('need', { width: 'half', note: 'Portal: the visitor-voice line, e.g. "I need help finding a site for my business".' }),
    tags('search_phrases', { note: 'Portal: other ways people ask for this service.' }),
  ],
  partners: [tags('search_phrases', { note: 'Portal: phrases that should find this partner in search.' })],
  news: [PARTNER({ note: 'Portal: the partner this story belongs to (lets that partner\'s people manage it).' }), SUBMITTED_BY()],
  events: [SUBMITTED_BY()],
  businesses: [SUBMITTED_BY()],
  development_opportunities: [SUBMITTED_BY()],
}

// Status dropdowns that gain the `in_review` choice (inserted after `draft`). Metadata only.
const STATUS_CHOICES = ['events', 'news', 'businesses', 'development_opportunities']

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

// Name clashes and conventions the doc relies on: stop before writing anything if the instance has moved on.
const PK_TYPES = { partners: 'integer', partner_categories: 'uuid', directus_users: 'uuid' }
for (const [c, type] of Object.entries(PK_TYPES)) {
  const pk = (await fieldsOf(c)).get('id')
  if (c !== 'directus_users' && pk?.type !== type) {
    console.error(`Expected ${c}.id to be ${type}, found ${pk?.type}. The model needs revisiting; nothing was written.`)
    process.exit(1)
  }
}
if (!existingCollections.get(GROUP) || existingCollections.get(GROUP).schema) {
  console.error(`Expected a Studio folder "${GROUP}". Nothing was written.`)
  process.exit(1)
}

// ── apply ────────────────────────────────────────────────────────────────────
async function ensureCollection(def) {
  const { collection: c, meta, fields, singleton } = def
  if (existingCollections.has(c)) {
    const have = existingCollections.get(c)
    if (!have.schema) throw new Error(`${c} exists as a folder, not a table`)
    same(`collection ${c}`)
    return
  }
  const [pkField] = fields
  await write('add', `collection ${c}${singleton ? ' (singleton)' : ''}`, 'POST', '/collections', {
    collection: c,
    meta: { collection: c, accountability: 'all', ...meta },
    schema: {},
    fields: [pkField],
  })
  existingCollections.set(c, { collection: c, schema: {}, meta })
  fieldCache.set(c, new Map([[pkField.field, pkField]]))
}

async function ensureRelation(c, fld, related, onDelete, meta = {}) {
  if (hasRelation(c, fld)) return same(`relation ${c}.${fld} → ${related}`)
  await write('add', `relation ${c}.${fld} → ${related} (on delete ${onDelete}${meta.one_field ? `, alias ${related}.${meta.one_field}` : ', no alias on ' + related})`, 'POST', '/relations', {
    collection: c,
    field: fld,
    related_collection: related,
    schema: { on_delete: onDelete },
    meta: { one_field: null, one_deselect_action: 'nullify', sort_field: null, ...meta },
  })
  existingRelations.push({ collection: c, field: fld, related })
}

function describe(spec) {
  const bits = [spec.type]
  if (spec.relation) bits.push(`→ ${spec.relation.related}`)
  if (spec.meta?.special?.includes('o2m')) bits.push('o2m alias')
  if (spec.schema?.default_value !== undefined) bits.push(`default ${JSON.stringify(spec.schema.default_value)}`)
  if (spec.schema?.is_nullable === false) bits.push('required')
  if (spec.schema?.is_unique) bits.push('unique')
  const ch = spec.meta?.options?.choices
  if (ch) bits.push(`[${ch.map((x) => x.value).join('|')}]`)
  return bits.join(', ')
}

async function ensureField(c, spec, { existing = false, junction } = {}) {
  const { relation, ...rest } = spec
  // `oneField` (the alias on the related side) is ours, not Directus's: keep it out of the field we send.
  const { oneField, ...fieldMeta } = rest.meta ?? {}
  const field = { ...rest, meta: fieldMeta }
  const have = await fieldsOf(c)
  if (have.has(field.field)) {
    const live = have.get(field.field)
    if (live.type !== field.type) note(`${c}.${field.field} exists as ${live.type}, the model wants ${field.type}: left as it is (never retyped)`)
    else same(`field ${c}.${field.field}`)
  } else {
    if (existing && field.type === 'alias') throw new Error(`refusing to add alias ${c}.${field.field} to an existing collection`)
    await write('add', `field ${c}.${field.field} (${describe(spec)})`, 'POST', `/fields/${c}`, field)
    have.set(field.field, field)
  }
  if (!relation) return
  const meta = {}
  if (oneField) meta.one_field = oneField
  // A junction's two sides point at each other so the Studio knows it is an m2m junction, even with no alias.
  if (junction) meta.junction_field = field.field === junction.left ? junction.right : junction.left
  await ensureRelation(c, field.field, relation.related, relation.onDelete, meta)
}

section('Collections (new, in the "portal" folder)')
for (const def of COLLECTIONS) {
  await ensureCollection(def)
  const [, ...rest] = def.fields
  // The o2m alias needs its relation first, so aliases go last (the relation comes from the child collection).
  const plain = rest.filter((x) => x.type !== 'alias')
  for (const spec of plain) await ensureField(def.collection, spec, { junction: def.junction })
  for (const [fld, related] of STAMP_RELATIONS) {
    if (plain.some((x) => x.field === fld)) await ensureRelation(def.collection, fld, related, 'SET NULL')
  }
}
// Aliases on new collections, after every relation exists.
for (const def of COLLECTIONS) for (const spec of def.fields.filter((x) => x.type === 'alias')) await ensureField(def.collection, spec)

section('Fields on existing collections (nullable, no default, no alias)')
for (const [c, specs] of Object.entries(EXTRA_FIELDS)) {
  if (!existingCollections.has(c)) throw new Error(`${c} does not exist on this instance`)
  for (const spec of specs) await ensureField(c, spec, { existing: true })
}

section('Status dropdowns: add the `in_review` choice (metadata only)')
for (const c of STATUS_CHOICES) {
  const live = (await fieldsOf(c)).get('status')
  const opts = live?.meta?.options ?? {}
  const list = opts.choices ?? []
  if (list.some((x) => x.value === 'in_review')) {
    same(`${c}.status has in_review`)
    continue
  }
  const at = list.findIndex((x) => x.value === 'draft')
  const next = [...list]
  next.splice(at === -1 ? list.length : at + 1, 0, { text: 'In review', value: 'in_review' })
  await write('change', `${c}.status choices: ${list.map((x) => x.value).join('|')} → ${next.map((x) => x.value).join('|')}`, 'PATCH', `/fields/${c}/status`, {
    meta: { options: { ...opts, choices: next } },
  })
}

// Facts the doc cites, printed so a reviewer can see them in the dry-run output.
section('Checks')
const unsluggedPartners = (await api('GET', `/items/partners?aggregate[count]=*&filter=${q({ _or: [{ slug: { _null: true } }, { slug: { _empty: true } }] })}`))?.[0]?.count
note(`partners without a slug: ${unsluggedPartners} (portal-backfill.mjs --slugs fills them)`)

summary('portal-schema')
