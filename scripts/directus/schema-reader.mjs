// A read-only "Schema Reader" service account, to replace the admin token that the ST8 projects keep in `.env` as
// DIRECTUS_TOKEN (insider/.env and summit-v2/.env hold the same Administrator token today).
//
//   DIRECTUS_TOKEN=… node scripts/directus/schema-reader.mjs                                   (dry-run, GET only)
//   DIRECTUS_ADMIN_TOKEN=… SCHEMA_READER_TOKEN=… node scripts/directus/schema-reader.mjs --apply
//
// What the token is for: `pnpm generate:types` and the dry-runs of the scripts in this folder. Directus only shows a
// non-admin token the collections and fields it may read, so the policy reads every content collection of every ST8
// app. It never writes, has no Studio access and no admin access.
//
// What it can NOT do, on purpose:
// - read live secrets: `password_reset_tokens`, `invites` and `invite_redemptions` (join codes), `push_subscriptions`
//   (device keys), `directus_flows` / `directus_operations` (the memberships Flow's headers hold the apps' sync secrets),
//   `directus_settings`;
// - read people's emails or other private user fields: `directus_users` is limited to id, names, role and status;
// - run a backup (`/schema/snapshot` is admin-only) or any `--apply`. Those still need an admin token, passed in the
//   shell as DIRECTUS_ADMIN_TOKEN for that one command and never stored in a `.env`.
//
// So with this token, type generation leaves out the excluded collections, and portal-flows.mjs can't dry-run (it reads
// Flows). Both are expected.
//
// Idempotent, matched by name. Creates one policy, its read permissions, one user (no role) and the access row. An
// existing permission row is never edited (a difference is reported with `!`); a collection added later is picked up
// by re-running the script. Nothing else is written.

import { api, write, same, note, section, summary, assertAdmin, q, json, DRY } from './lib.mjs'

const POLICY = {
  name: 'Schema Reader',
  icon: 'menu_book',
  description:
    'Read-only service policy for scripts (type generation, dry-runs). Reads content collections and the access model; ' +
    'no writes, no Studio, no secrets. Created by portal/scripts/directus/schema-reader.mjs.',
}

/** Collections holding live secrets or codes: never readable by this token. */
const EXCLUDED = new Set(['password_reset_tokens', 'invites', 'invite_redemptions', 'push_subscriptions'])

/** System collections the scripts read, with the fields allowed (`*` = all). */
const SYSTEM = {
  directus_roles: ['*'],
  directus_policies: ['*'],
  directus_permissions: ['*'],
  directus_access: ['*'],
  directus_folders: ['*'],
  directus_files: ['*'],
  directus_users: ['id', 'first_name', 'last_name', 'role', 'status', 'policies'],
}

await assertAdmin()

// ── which collections ────────────────────────────────────────────────────────
const all = await api('GET', '/collections?limit=-1')
const content = all
  .filter((c) => !c.collection.startsWith('directus_') && c.schema) // folders (no schema) need no permission
  .map((c) => c.collection)
  .sort()
const readable = content.filter((c) => !EXCLUDED.has(c))
const missingExcluded = [...EXCLUDED].filter((c) => !content.includes(c))
if (missingExcluded.length) note(`excluded collections not on this instance (fine): ${missingExcluded.join(', ')}`)

const wanted = [
  ...readable.map((collection) => ({ collection, action: 'read', permissions: {}, fields: ['*'] })),
  ...Object.entries(SYSTEM).map(([collection, fields]) => ({ collection, action: 'read', permissions: {}, fields })),
]

// ── policy ───────────────────────────────────────────────────────────────────
section('Policy')
let policyId
{
  const [found] = await api(
    'GET',
    `/policies?limit=1&fields=id,admin_access,app_access&filter=${q({ name: { _eq: POLICY.name } })}`,
  )
  if (found) {
    if (found.admin_access || found.app_access)
      note(`policy "${POLICY.name}" has admin_access or app_access set: check it by hand`)
    same(`policy "${POLICY.name}"`)
    policyId = found.id
  } else {
    const created = await write('add', `policy "${POLICY.name}" (no admin, no Studio)`, 'POST', '/policies', {
      ...POLICY,
      admin_access: false,
      app_access: false,
      enforce_tfa: false,
    })
    policyId = created?.id ?? `<${POLICY.name}>`
  }
}

// ── permissions ──────────────────────────────────────────────────────────────
section(`Read permissions (${readable.length} content collections, ${Object.keys(SYSTEM).length} system)`)
const existing = policyId.startsWith?.('<')
  ? []
  : await api(
      'GET',
      `/permissions?limit=-1&fields=id,collection,action,permissions,fields&filter=${q({ policy: { _eq: policyId } })}`,
    )
for (const e of existing) {
  if (e.action !== 'read')
    note(`${e.collection}.${e.action} exists on "${POLICY.name}" but this policy should only read: remove it by hand`)
  else if (EXCLUDED.has(e.collection))
    note(`${e.collection}.read exists on "${POLICY.name}" but the collection is excluded: remove it by hand`)
}
for (const p of wanted) {
  const found = existing.find((e) => e.collection === p.collection && e.action === p.action)
  if (found) {
    const differs =
      json([...(found.fields ?? [])].sort()) !== json([...p.fields].sort()) ||
      json(found.permissions ?? {}) !== json(p.permissions)
    if (differs) note(`${p.collection}.read exists and differs (fields ${json(found.fields)}): left as it is`)
    else same(`${p.collection}.read`)
    continue
  }
  const label = p.fields[0] === '*' ? p.collection : `${p.collection} (${p.fields.join(', ')})`
  await write('add', `read ${label}`, 'POST', '/permissions', { policy: policyId, ...p })
}
console.log(
  `  not readable: ${[...EXCLUDED].filter((c) => content.includes(c)).join(', ')}, directus_flows, directus_operations, directus_settings, user emails`,
)

// ── service account ──────────────────────────────────────────────────────────
section('Service account "Schema Reader"')
const [svc] = await api(
  'GET',
  `/users?limit=1&fields=id,role,status&filter=${q({ first_name: { _eq: 'Schema' }, last_name: { _eq: 'Reader' } })}`,
)
let userId = svc?.id
if (svc) {
  if (svc.role) note(`"Schema Reader" has a role (${svc.role}); it should have none`)
  same('user "Schema Reader"')
} else {
  const token = process.env.SCHEMA_READER_TOKEN
  if (!DRY && !token)
    note('SCHEMA_READER_TOKEN not set: the user is created without a token; generate one in the Studio')
  const created = await write(
    'add',
    `user "Schema Reader" (role none, status active${token ? ', static token from SCHEMA_READER_TOKEN' : ', no token yet'})`,
    'POST',
    '/users',
    {
      first_name: 'Schema',
      last_name: 'Reader',
      description:
        'Read-only service account for ST8 scripts (type generation, dry-runs). Token goes in each project .env as DIRECTUS_TOKEN. Created by portal/scripts/directus/schema-reader.mjs.',
      status: 'active',
      role: null,
      ...(token ? { token } : {}),
    },
  )
  userId = created?.id ?? '<Schema Reader user>'
}
if (!String(userId).startsWith('<') && !String(policyId).startsWith('<')) {
  const [found] = await api('GET', `/access?limit=1&filter=${q({ user: { _eq: userId }, policy: { _eq: policyId } })}`)
  if (found) same('"Schema Reader" policy → user')
  else
    await write('add', '"Schema Reader" policy → user "Schema Reader"', 'POST', '/access', {
      user: userId,
      policy: policyId,
    })
} else {
  await write('add', '"Schema Reader" policy → user "Schema Reader"', 'POST', '/access', {
    user: userId,
    policy: policyId,
  })
}

summary('schema-reader')
