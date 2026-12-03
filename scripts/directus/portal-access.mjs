// Portal upgrade, step 3: policies, permissions, the app → policy mapping and the "Portal Server" service account
// (docs/upgrade-plan.md §4–§5; the matrix and the reasons are in docs/directus/portal-schema.md, "Access").
// Run after portal-schema.mjs --apply (the permissions name its collections).
//
//   DIRECTUS_TOKEN=… node scripts/directus/portal-access.mjs              (dry-run: prints the diff, GET only)
//   DIRECTUS_ADMIN_TOKEN=… PORTAL_SERVER_TOKEN=… node scripts/directus/portal-access.mjs --apply
//
// Model, following layers/st8-auth's contract and Insider's `Insider Server`:
// - All portal writes go through portal server routes that check ownership first, using the `Portal Server` account.
//   The browser never talks to Directus. A member's own Directus token (which can reach the browser through the
//   layer's /api/auth/websocket token route) therefore gets READ rules only: a direct write would skip the server's
//   input cleaning, rate limits and review rules.
// - `Portal Server` can never publish: every create or update of a reviewable item must carry a status of draft,
//   in_review or archived (events: deleted). Publishing, returning and unpublishing are done with the moderator's own
//   token, through `Portal Moderator`, so a leaked server token cannot put anything live.
// - `Portal Server` grants only the four portal policies through directus_access, only on user-level rows, and only
//   writes `memberships` rows for app = portal (roles member or contributor; moderators and admins are set in the
//   Studio).
//
// Idempotent, matched by name. Only the five portal policies are created or given permissions; an existing permission
// row is never edited (a difference is reported with `!`), except Portal Server's directus_access grant rules when
// only their list of portal policies changed (`~`). Existing Insider, Summit, Public and `User` policies, roles
// and app_role_policies rows are read for ids and never written.

import { api, write, same, note, section, summary, assertAdmin, q, DRY, PORTAL_POLICY_NAMES, json } from './lib.mjs'

const ME = { _eq: '$CURRENT_USER' }
const CRUD = ['create', 'read', 'update', 'delete']
const P = (collection, action, permissions = {}, fields = ['*'], extra = {}) => ({ collection, action, permissions, fields, ...extra })

// ── policies ─────────────────────────────────────────────────────────────────
const POLICIES = {
  member: { name: PORTAL_POLICY_NAMES.member, icon: 'person', description: 'Every signed-in portal user: reads their own submissions and partner links. No writes (they go through the portal server). Created by portal/scripts/directus/portal-access.mjs.' },
  contributor: { name: PORTAL_POLICY_NAMES.contributor, icon: 'storefront', description: 'Partner staff: also reads the partner rows, services, people and content of partners they belong to (active partner_members row). No writes. Created by portal/scripts/directus/portal-access.mjs.' },
  moderator: { name: PORTAL_POLICY_NAMES.moderator, icon: 'fact_check', description: 'ST8 staff in the portal review queue: reads every portal submission and sets its status (approve, return, unpublish). Created by portal/scripts/directus/portal-access.mjs.' },
  admin: { name: PORTAL_POLICY_NAMES.admin, icon: 'admin_panel_settings', description: 'SO-TIER portal admins (on top of Portal Moderator): publish, unpublish and archive partners from /manage. Created by portal/scripts/directus/portal-access.mjs.' },
  server: { name: PORTAL_POLICY_NAMES.server, icon: 'dns', description: 'Scoped service policy for the portal server (so-tier.com). Creates ST8 Member users, grants only the Portal policies, writes portal submissions but can never publish them. Created by portal/scripts/directus/portal-access.mjs.' },
}
// Policies the service account may attach or detach on users (the ones app_role_policies maps for app portal).
const GRANTABLE = ['member', 'contributor', 'moderator', 'admin']

// ── collections ──────────────────────────────────────────────────────────────
// Items a member submits and staff review. Value: the statuses the portal server may write (never published).
const REVIEWABLE = {
  events: ['draft', 'in_review', 'deleted'], // events archive as `deleted` (existing convention)
  news: ['draft', 'in_review', 'archived'],
  businesses: ['draft', 'in_review', 'archived'],
  development_opportunities: ['draft', 'in_review', 'archived'],
  podcast_shows: ['draft', 'in_review', 'archived'],
  podcast_episodes: ['draft', 'in_review', 'archived'],
  promotions: ['draft', 'in_review', 'archived'],
}
// Every status a moderator may set, per collection.
const MODERATOR_STATUSES = {
  events: ['published', 'draft', 'in_review', 'deleted'],
  ...Object.fromEntries(Object.keys(REVIEWABLE).filter((c) => c !== 'events').map((c) => [c, ['published', 'draft', 'in_review', 'archived']])),
}
// Items tied to a partner through a `partner` m2o.
const PARTNER_LINKED = ['events', 'news', 'podcast_shows', 'podcast_episodes', 'promotions']
// development_opportunities' alias fields and their junctions: a reader of `fields=*` needs each junction too.
const DEVOPP_JUNCTIONS = ['development_opportunities_partners', 'development_opportunities_files', 'development_opportunities_counties']

// A partners row the current user belongs to. `$FOLLOW` walks partner_members.partner backwards without an alias on
// `partners` (an alias there would break other apps' `partners?fields=*` reads; see the doc, "Risks").
const MY_PARTNER = { '$FOLLOW(partner_members, partner)': { _some: { _and: [{ user: ME }, { status: { _eq: 'active' } }] } } }
const MY_DEVOPP = { partners: { _some: { partners_id: MY_PARTNER } } }

// Partner profile fields the server may change for a contributor. Not status, slug, sort, owner, category or the
// legacy service fields: staff keep those (services move to partners_services).
// Every partner status (the existing dropdown); only Portal Admin sets it from the portal.
const PARTNER_STATUSES = ['published', 'draft', 'archived']

const PARTNER_PROFILE_FIELDS = ['partner', 'description', 'email', 'phone', 'website', 'address', 'address_two', 'city', 'state', 'zip', 'location', 'logo', 'search_phrases']

function permissionsFor(key, ids) {
  switch (key) {
    case 'member':
      return [
        // Their own submissions, whatever the status. `fields=*` on development_opportunities and podcast_shows
        // expands their alias fields, so the related rows are readable for the same items.
        ...Object.keys(REVIEWABLE).map((c) => P(c, 'read', { submitted_by: ME })),
        ...DEVOPP_JUNCTIONS.map((c) => P(c, 'read', { development_opportunities_id: { submitted_by: ME } })),
        P('partner_members', 'read', { user: ME }, ['id', 'partner', 'role', 'status']),
      ]
    case 'contributor':
      return [
        P('partners', 'read', MY_PARTNER),
        P('partners_services', 'read', { partners_id: MY_PARTNER }),
        P('partner_members', 'read', { partner: MY_PARTNER }, ['id', 'user', 'partner', 'role', 'status']),
        ...PARTNER_LINKED.map((c) => P(c, 'read', { partner: MY_PARTNER })),
        P('development_opportunities', 'read', MY_DEVOPP),
        ...DEVOPP_JUNCTIONS.map((c) => P(c, 'read', { development_opportunities_id: MY_DEVOPP })),
      ]
    case 'moderator':
      return [
        ...Object.keys(REVIEWABLE).map((c) => P(c, 'read')),
        ...DEVOPP_JUNCTIONS.map((c) => P(c, 'read')),
        ...['partners', 'partners_services', 'partner_members', 'portal_reviews', 'search_misses'].map((c) => P(c, 'read')),
        // Approve / return / unpublish: the status, nothing else, and only to a known value.
        ...Object.entries(MODERATOR_STATUSES).map(([c, list]) => P(c, 'update', {}, ['status'], { validation: { status: { _in: list } } })),
      ]
    case 'admin':
      // Partner status from /manage (the admin's own token): the status, nothing else, and only to a known value.
      return [P('partners', 'update', {}, ['status'], { validation: { status: { _in: PARTNER_STATUSES } } })]
    case 'server': {
      const grantable = GRANTABLE.map((k) => ids[k])
      const deleteFiles = ids.avatarFolder ? { _or: [{ uploaded_by: ME }, { folder: { _eq: ids.avatarFolder } }] } : { uploaded_by: ME }
      return [
        // ── layers/st8-auth contract (its README, "Contract with the host app"), as Summit Server has it ──
        P('directus_users', 'read', {}, ['id', 'email', 'first_name', 'last_name', 'avatar', 'title', 'location', 'status', 'role', 'provider', 'last_access']),
        // New users are always active ST8 Members: role and status are presets, not writable fields.
        P('directus_users', 'create', null, ['email', 'password', 'first_name', 'last_name', 'title', 'avatar'], { presets: { role: ids.role, status: 'active' } }),
        // Password and profile basics only, never on an administrator (by role or by an admin policy on the user) or a
        // role-less service account.
        P('directus_users', 'update', {
          _and: [
            { role: { _nnull: true } },
            ...ids.adminRoles.map((id) => ({ role: { _neq: id } })),
            { policies: { _none: { policy: { _in: ids.adminPolicies } } } },
          ],
        }, ['first_name', 'last_name', 'title', 'avatar', 'password']),
        P('memberships', 'read'),
        // Only the portal's own memberships, and never a staff role (moderator and admin are set in the Studio).
        P('memberships', 'create', null, ['*'], { validation: { _and: [{ app: { _eq: 'portal' } }, { role: { _in: ['member', 'contributor'] } }] } }),
        P('memberships', 'update', { app: { _eq: 'portal' } }, ['status', 'role', 'suspended_until', 'suspended_reason'], { validation: { role: { _in: ['member', 'contributor'] } } }),
        ...['create', 'read', 'update'].map((a) => P('profiles', a)),
        ...CRUD.map((a) => P('profiles_counties', a)),
        ...['create', 'read', 'update'].map((a) => P('password_reset_tokens', a)),
        P('app_role_policies', 'read'),
        P('industries', 'read'),
        P('counties', 'read'),
        P('directus_roles', 'read', {}, ['id', 'name']),
        P('directus_policies', 'read', {}, ['id', 'name']),
        // Additive grants: only user-level rows, only the portal's policies.
        P('directus_access', 'read', {}, ['id', 'role', 'user', 'policy']),
        P('directus_access', 'create', null, ['user', 'policy'], { validation: { _and: [{ policy: { _in: grantable } }, { user: { _nnull: true } }] } }),
        P('directus_access', 'delete', { _and: [{ policy: { _in: grantable } }, { user: { _nnull: true } }] }),
        P('directus_files', 'create'),
        P('directus_files', 'read'),
        P('directus_files', 'update', { uploaded_by: ME }),
        // Its own uploads, and replaced avatars in "Member avatars" (as Summit Server).
        P('directus_files', 'delete', deleteFiles),
        P('directus_folders', 'read'),

        // ── portal content ──
        P('partners', 'read'),
        P('partners', 'update', {}, PARTNER_PROFILE_FIELDS),
        P('partner_categories', 'read'),
        ...['create', 'read', 'delete'].map((a) => P('partners_services', a)),
        ...['create', 'read', 'update'].map((a) => P('partner_members', a)),
        // Reviewable items: created as draft or in_review with a submitter; every update must say its status, and it
        // can't be `published` (so editing a live item takes it back to review, and the server can't publish).
        ...Object.entries(REVIEWABLE).flatMap(([c, list]) => [
          P(c, 'read'),
          P(c, 'create', null, ['*'], { validation: { _and: [{ status: { _in: list.filter((s) => s !== 'deleted' && s !== 'archived') } }, { submitted_by: { _submitted: true } }, { submitted_by: { _nnull: true } }] } }),
          P(c, 'update', {}, ['*'], { validation: { _and: [{ status: { _submitted: true } }, { status: { _in: list } }] } }),
        ]),
        ...DEVOPP_JUNCTIONS.flatMap((c) => ['create', 'read', 'update', 'delete'].map((a) => P(c, a))),
        P('journeys', 'read'),
        P('portal_globals', 'read'),
        ...['create', 'read', 'update'].map((a) => P('search_misses', a)),
        ...['create', 'read'].map((a) => P('portal_reviews', a)),
      ]
    }
  }
}

// app → policies, consumed by st8-auth's syncAccess. Moderators and admins keep the member rules for their own
// submissions. A contributor without an active partner_members row reads nothing more than a member.
const MAPPING = [
  ['portal', 'member', ['member']],
  ['portal', 'contributor', ['member', 'contributor']],
  ['portal', 'moderator', ['member', 'moderator']],
  ['portal', 'admin', ['member', 'moderator', 'admin']],
]

// ── helpers ──────────────────────────────────────────────────────────────────
const isPlaceholder = (id) => String(id).startsWith('<')
const OURS = new Set(Object.values(POLICIES).map((p) => p.name))

async function ensurePolicy(def) {
  const [found] = await api('GET', `/policies?limit=1&fields=id,name,description,admin_access,app_access&filter=${q({ name: { _eq: def.name } })}`)
  if (found) {
    if (found.admin_access || found.app_access) note(`policy "${def.name}" exists with admin_access=${found.admin_access}, app_access=${found.app_access}: left as it is, check it by hand`)
    if (found.description !== def.description) note(`policy "${def.name}": description differs from the definition (left as it is)`)
    same(`policy "${def.name}"`)
    return found.id
  }
  const created = await write('add', `policy "${def.name}" (no admin, no Studio)`, 'POST', '/policies', { ...def, admin_access: false, app_access: false, enforce_tfa: false })
  return created?.id ?? `<${def.name}>`
}

function describePerm(p) {
  const bits = []
  if (p.permissions && Object.keys(p.permissions).length) bits.push(`rows ${json(p.permissions)}`)
  else if (p.permissions === null) bits.push('rows: n/a')
  else bits.push('all rows')
  if (p.validation) bits.push(`validation ${json(p.validation)}`)
  if (p.presets) bits.push(`presets ${json(p.presets)}`)
  bits.push(`fields ${p.fields.join(',')}`)
  return bits.join('; ')
}

/** True when an existing Portal Server directus_access rule differs from the definition only in its policy list. */
function grantListOnly(policyId, found, p) {
  if (policyId !== ids.server || p.collection !== 'directus_access' || !['create', 'delete'].includes(p.action)) return false
  if (json([...(found.fields ?? [])].sort()) !== json([...p.fields].sort())) return false
  // Swap every portal policy id (or placeholder) for one token, then compare: anything else that differs is left alone.
  const known = new Set([...Object.keys(POLICIES).map((k) => ids[k]), ...Object.values(POLICIES).map((d) => `<${d.name}>`)])
  const norm = (v) => JSON.stringify(v ?? null, (_k, x) => (Array.isArray(x) && x.length && x.every((i) => known.has(i)) ? ['<portal policies>'] : x))
  return norm(found.permissions) === norm(p.permissions) && norm(found.validation) === norm(p.validation)
}

async function ensurePermissions(policyName, policyId, list) {
  if (!OURS.has(policyName)) throw new Error(`refusing to touch permissions of "${policyName}"`)
  const existing = isPlaceholder(policyId) ? [] : await api('GET', `/permissions?limit=-1&filter=${q({ policy: { _eq: policyId } })}`)
  for (const p of list) {
    const found = existing.find((e) => e.collection === p.collection && e.action === p.action)
    if (found) {
      const differs = json(found.permissions ?? null) !== json(p.permissions ?? null) || json(found.validation ?? null) !== json(p.validation ?? null) || json([...(found.fields ?? [])].sort()) !== json([...p.fields].sort())
      // The one exception to "never edit": Portal Server's directus_access grant rules, when the only difference is the
      // list of grantable portal policies (a policy added to GRANTABLE, as Portal Admin was). Without it syncAccess
      // can't attach the new policy. Nothing else on the row is touched.
      if (differs && grantListOnly(policyId, found, p)) {
        await write('change', `${p.collection}.${p.action}: grantable policies → ${GRANTABLE.map((k) => POLICIES[k].name).join(', ')}`, 'PATCH', `/permissions/${found.id}`, { permissions: p.permissions ?? null, validation: p.validation ?? null })
        continue
      }
      if (differs) note(`${p.collection}.${p.action} exists and differs from the definition: left as it is (edit by hand if intended)`)
      else same(`${p.collection}.${p.action}`)
      continue
    }
    await write('add', `${p.collection}.${p.action}: ${describePerm(p)}`, 'POST', '/permissions', { policy: policyId, ...p })
  }
}

async function ensureAccess(row, label) {
  if (!isPlaceholder(row.policy) && !isPlaceholder(row.user)) {
    const [found] = await api('GET', `/access?limit=1&filter=${q({ user: { _eq: row.user }, policy: { _eq: row.policy } })}`)
    if (found) return same(label)
  }
  await write('add', label, 'POST', '/access', row)
}

// ── read what exists ─────────────────────────────────────────────────────────
await assertAdmin()
const ids = {}
const [role] = await api('GET', `/roles?limit=1&fields=id&filter=${q({ name: { _eq: 'ST8 Member' } })}`)
if (!role) {
  console.error('Role "ST8 Member" is missing (insider/scripts/directus/access.mjs creates it). Nothing was written.')
  process.exit(1)
}
ids.role = role.id
ids.adminPolicies = (await api('GET', `/policies?limit=-1&fields=id&filter=${q({ admin_access: { _eq: true } })}`)).map((p) => p.id)
ids.adminRoles = [...new Set((await api('GET', `/access?limit=-1&fields=role&filter=${q({ policy: { _in: ids.adminPolicies }, role: { _nnull: true } })}`)).map((a) => a.role))]
ids.avatarFolder = (await api('GET', `/folders?limit=1&fields=id&filter=${q({ name: { _eq: 'Member avatars' } })}`))?.[0]?.id ?? null
if (!ids.avatarFolder) note('Files folder "Member avatars" not found: Portal Server may delete only its own uploads')

// Every portal collection the permissions name must exist (portal-schema.mjs first), except in a dry-run.
const collections = new Set((await api('GET', '/collections')).map((c) => c.collection))
const named = new Set(['member', 'contributor', 'moderator', 'admin', 'server'].flatMap((k) => permissionsFor(k, { ...ids, member: '<m>', contributor: '<c>', moderator: '<mod>', admin: '<adm>' }).map((p) => p.collection)))
const missing = [...named].filter((c) => !c.startsWith('directus_') && !collections.has(c))
if (missing.length) {
  if (DRY) note(`not created yet (portal-schema.mjs adds them): ${missing.join(', ')}`)
  else {
    console.error(`Run portal-schema.mjs --apply first; missing: ${missing.join(', ')}. Nothing was written.`)
    process.exit(1)
  }
}

// ── policies and permissions ─────────────────────────────────────────────────
section('Policies')
for (const [key, def] of Object.entries(POLICIES)) ids[key] = await ensurePolicy(def)
for (const key of Object.keys(POLICIES)) {
  section(`Permissions: ${POLICIES[key].name}`)
  await ensurePermissions(POLICIES[key].name, ids[key], permissionsFor(key, ids))
}

// ── app_role_policies ────────────────────────────────────────────────────────
section('app_role_policies (app portal)')
const existingMap = await api('GET', '/items/app_role_policies?limit=-1&fields=unique_key,app,role,policy')
const portalRows = existingMap.filter((m) => m.app === 'portal')
const wantedKeys = new Set()
for (const [app, roleName, keys] of MAPPING)
  for (const k of keys) {
    const unique_key = `${app}:${roleName}:${ids[k]}`
    wantedKeys.add(unique_key)
    if (existingMap.some((m) => m.unique_key === unique_key)) {
      same(`${app}/${roleName} → ${POLICIES[k].name}`)
      continue
    }
    await write('add', `${app}/${roleName} → ${POLICIES[k].name}`, 'POST', '/items/app_role_policies', { unique_key, app, role: roleName, policy: ids[k] })
  }
for (const m of portalRows) if (!wantedKeys.has(m.unique_key)) note(`existing portal row ${m.unique_key} is not in the definition: left as it is`)

// ── service account ──────────────────────────────────────────────────────────
section('Service account "Portal Server"')
const [svc] = await api('GET', `/users?limit=1&fields=id,role,status&filter=${q({ first_name: { _eq: 'Portal' }, last_name: { _eq: 'Server' } })}`)
let svcId = svc?.id
if (svc) {
  if (svc.role) note(`"Portal Server" has a role (${svc.role}); the model expects none`)
  same('user "Portal Server"')
} else {
  const token = process.env.PORTAL_SERVER_TOKEN
  if (!DRY && !token) note('PORTAL_SERVER_TOKEN not set: the user is created without a token; generate one in the Studio and put it in Vercel as DIRECTUS_SERVER_TOKEN')
  const created = await write('add', `user "Portal Server" (role none, status active${token ? ', static token from PORTAL_SERVER_TOKEN' : ', no token yet'})`, 'POST', '/users', {
    first_name: 'Portal',
    last_name: 'Server',
    description: 'Service account for the portal server (so-tier.com). Token lives in Vercel env DIRECTUS_SERVER_TOKEN. Created by portal/scripts/directus/portal-access.mjs.',
    status: 'active',
    role: null,
    ...(token ? { token } : {}),
  })
  svcId = created?.id ?? '<Portal Server user>'
}
await ensureAccess({ user: svcId, policy: ids.server }, '"Portal Server" policy → user "Portal Server"')

console.log('\nIDs for the portal env (NUXT_PUBLIC_DIRECTUS_POLICY_* if the app needs them):')
console.log(json({ role: ids.role, ...Object.fromEntries(Object.keys(POLICIES).map((k) => [k, ids[k]])), serverUser: svcId }))
summary('portal-access')
