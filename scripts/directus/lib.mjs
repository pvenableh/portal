// Shared helpers for the portal's Directus scripts (docs/directus/portal-schema.md).
//
// The portal shares one Directus (manage.so-tier.com) with Industry Insider and Summit, so these scripts are built to
// be safe to run by anyone at any time:
//
// - **Dry-run is the default.** Without `--apply` a script only sends GET requests, reads the live schema and prints
//   the changes it would make as a diff (`+` add, `~` change, `=` already there). Any other method is refused here,
//   before it reaches the network, whatever the script asks for.
// - **Writing needs two things:** the `--apply` flag and an admin token in `DIRECTUS_ADMIN_TOKEN`. The script checks
//   that the token really is an administrator's before its first write.
// - **Additive only.** DELETE is refused in every mode. PATCH is used for the handful of changes each script lists
//   (a choice added to a status dropdown, a Flow step linked); nothing drops, renames or retypes a field or
//   collection, and nothing edits an Insider or Summit policy, role or `app_role_policies` row.
//
// Reads use `DIRECTUS_TOKEN` (any token that can read the schema; Insider's read token works) or, with `--apply`, the
// admin token. Both come from the environment or from a `.env` at the repo root (never committed). Plain Node 22, no
// dependencies:
//
//   DIRECTUS_TOKEN=… node scripts/directus/portal-schema.mjs            (dry-run)
//   DIRECTUS_ADMIN_TOKEN=… node scripts/directus/portal-schema.mjs --apply

import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

/** Minimal .env loader (repo root, or `--env-file <path>`), so the scripts need no dependencies. Never overrides. */
function loadEnv(file) {
  if (!file || !existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m || process.env[m[1]] !== undefined) continue
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

export const arg = (name) => {
  const i = process.argv.indexOf(name)
  return i > -1 ? process.argv[i + 1] : undefined
}
export const flag = (name) => process.argv.includes(name)

loadEnv(arg('--env-file') ? resolve(arg('--env-file')) : resolve(ROOT, '.env'))

export const APPLY = flag('--apply')
export const DRY = !APPLY
if (flag('--dry-run') && APPLY) {
  console.error('Pass either --dry-run or --apply, not both.')
  process.exit(1)
}

export const URL_ = (process.env.DIRECTUS_URL || 'https://manage.so-tier.com').replace(/\/$/, '')
const TOKEN = APPLY ? process.env.DIRECTUS_ADMIN_TOKEN : process.env.DIRECTUS_TOKEN || process.env.DIRECTUS_ADMIN_TOKEN

if (!TOKEN) {
  console.error(
    APPLY
      ? '--apply needs an admin token in DIRECTUS_ADMIN_TOKEN.'
      : 'Set DIRECTUS_TOKEN (a token that can read the schema) for a dry-run.',
  )
  process.exit(1)
}

let requests = 0
let writes = 0

/**
 * The only way these scripts reach Directus. Non-GET requests are refused unless `--apply` was passed, and DELETE is
 * refused always (the scripts are additive; rollbacks are described in the doc and done by hand).
 */
export async function api(method, path, body, { allow404 = false } = {}) {
  if (method !== 'GET' && !APPLY) throw new Error(`refused ${method} ${path}: dry-run sends GET requests only`)
  if (method === 'DELETE') throw new Error(`refused DELETE ${path}: these scripts never delete`)
  requests++
  if (method !== 'GET') writes++
  const res = await fetch(URL_ + path, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 204) return null
  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  if (!res.ok) {
    if (allow404 && (res.status === 404 || res.status === 403)) return null
    const msg = json?.errors?.map((e) => e.message).join('; ') || text.slice(0, 300)
    throw new Error(`${method} ${path} → ${res.status}: ${msg}`)
  }
  return json?.data ?? json
}

// ── the plan / diff ──────────────────────────────────────────────────────────
const plan = { add: 0, change: 0, same: 0 }

/** Something that already matches: printed with `=` only when `--verbose`. */
export function same(label) {
  plan.same++
  if (flag('--verbose')) console.log(`  = ${label}`)
}

/** Print a planned change and, with --apply, make it. `kind` is 'add' (+) or 'change' (~). Returns the API result. */
export async function write(kind, label, method, path, body) {
  plan[kind]++
  console.log(`  ${kind === 'add' ? '+' : '~'} ${label}`)
  if (DRY) return null
  return api(method, path, body)
}

export function note(label) {
  console.log(`  ! ${label}`)
}

export function section(title) {
  console.log(`\n${title}`)
}

/** Final line every script prints; the doc quotes these. */
export function summary(name) {
  const mode = APPLY ? 'APPLIED' : 'DRY-RUN'
  console.log(
    `\n[${name}] ${mode}: ${plan.add} to add, ${plan.change} to change, ${plan.same} already in place. ` +
      `${requests} requests sent, ${writes} writes.`,
  )
}

/** Before the first write: the admin token must belong to an administrator (so a half-applied run can't happen). */
export async function assertAdmin() {
  if (DRY) return
  const me = await api('GET', '/users/me?fields=id,role.policies.policy.admin_access,policies.policy.admin_access')
  const isAdmin = (rows) => rows?.some((p) => p?.policy?.admin_access)
  const admin = isAdmin(me?.role?.policies) || isAdmin(me?.policies)
  if (!admin) {
    console.error('DIRECTUS_ADMIN_TOKEN does not belong to an administrator. Nothing was written.')
    process.exit(1)
  }
}

export const q = (obj) => encodeURIComponent(JSON.stringify(obj))
export const json = (v) => JSON.stringify(v)

/** The four policies this upgrade adds, by key. Shared by portal-access.mjs and portal-flows.mjs. */
export const PORTAL_POLICY_NAMES = {
  member: 'Portal Member',
  contributor: 'Portal Contributor',
  moderator: 'Portal Moderator',
  admin: 'Portal Admin',
  server: 'Portal Server',
}

/** Statuses a portal submission moves through (docs/directus/portal-schema.md, "Review statuses"). */
export const REVIEW_STATUS = 'in_review'
