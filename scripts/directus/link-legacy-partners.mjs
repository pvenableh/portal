// Link the legacy partner accounts (Directus role "User") to their partners, so they can use /manage.
//
//   DIRECTUS_TOKEN=… node scripts/directus/link-legacy-partners.mjs                     1. propose: write the review file
//   DIRECTUS_TOKEN=… node scripts/directus/link-legacy-partners.mjs --file <csv>        2. dry-run the reviewed file
//   DIRECTUS_ADMIN_TOKEN=… node scripts/directus/link-legacy-partners.mjs --file <csv> --apply   3. write it
//
// 1. Without --file it reads the User-role accounts, the partners and the existing links, and writes a CSV (default
//    scripts/directus/out/legacy-partner-links.csv, git-ignored: it holds names and emails) with one row per suggested
//    (person, partner) pair and one row per person with no suggestion. Where a suggestion comes from:
//      owner   the person created the partner row (partners.owner)                          → link=yes, role owner
//      email   the person's email is the partner's email                                    → link=yes, role owner
//      domain  the person's email domain is the partner's website or email domain           → link blank, role editor
//    Domain matches are never pre-approved: shared domains (cornell.edu, county .gov) match people from other offices.
// 2. Staff review the file: set `link` to yes on the rows to write, fix `role` (owner or editor), and fill `partner_id`
//    on an unmatched person's row to link them by hand. Rows without link=yes are ignored.
// 3. With --file it reads the reviewed rows and, for each link=yes, does what /manage/people's "Link" does:
//      - partner_members (user, partner, role, active, unique_key `<user>:<partner>`): created, or a `pending` row
//        activated. A `removed` row is left alone (staff unlinked them on purpose) and reported.
//      - the person's `portal` membership: created as `contributor` (active, joined_via `legacy-link`), or raised from
//        `member`. Staff roles, suspensions and other statuses are left alone.
//    The memberships Flow then grants the Portal policies (sync-access). Their Directus role stays "User" (decision D6).
//    Suspended or inactive accounts and administrators are skipped. Nothing is deleted. Nobody is emailed: tell
//    them first (docs/cutover-checklist.md §4, step 10).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { api, write, same, note, section, summary, assertAdmin, arg, q, APPLY, ROOT } from './lib.mjs'

const LEGACY_ROLE = 'User'
const GENERIC_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'aol.com',
  'icloud.com', 'me.com', 'mac.com', 'verizon.net', 'stny.rr.com', 'twcny.rr.com', 'rochester.rr.com', 'frontiernet.net',
  'protonmail.com', 'comcast.net', 'att.net',
])
const COLUMNS = ['link', 'role', 'partner_id', 'partner', 'user_email', 'user_name', 'reason', 'user_status', 'last_sign_in', 'note', 'user_id']

const file = arg('--file')
const out = resolve(ROOT, arg('--out') ?? 'scripts/directus/out/legacy-partner-links.csv')

// ── CSV (RFC 4180: quotes doubled, fields with , " or newlines quoted) ─────────
const cell = (v) => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
function parseCsv(text) {
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [head = [], ...body] = rows.filter((r) => r.some((x) => x.trim()))
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])))
}

const emailDomain = (e) => e?.split('@')[1]?.trim().toLowerCase() || null
function host(s) {
  if (!s) return null
  try {
    return new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname.replace(/^www\d*\./, '').toLowerCase()
  } catch {
    return null
  }
}
const sameSite = (a, b) => a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`)
const fullName = (u) => [u.first_name, u.last_name].filter(Boolean).join(' ')

// ── shared reads ─────────────────────────────────────────────────────────────
const [role] = await api('GET', `/roles?limit=1&fields=id&filter=${q({ name: { _eq: LEGACY_ROLE } })}`)
if (!role) {
  console.error(`Role "${LEGACY_ROLE}" not found. Nothing was done.`)
  process.exit(1)
}
const users = await api('GET', `/users?limit=-1&fields=id,email,first_name,last_name,status,last_access,role&filter=${q({ role: { _eq: role.id } })}`)
const partners = await api('GET', '/items/partners?limit=-1&fields=id,partner,status,owner,email,website&sort=id')
const links = await api('GET', '/items/partner_members?limit=-1&fields=id,user,partner,role,status,unique_key')
const memberships = await api('GET', `/items/memberships?limit=-1&fields=id,user,role,status&filter=${q({ app: { _eq: 'portal' } })}`)
const partnerById = new Map(partners.map((p) => [p.id, p]))
const linkOf = (user, partner) => links.find((l) => l.unique_key === `${user}:${partner}`)

if (!file) propose()
else await applyFile()

// ── 1. propose ───────────────────────────────────────────────────────────────
function propose() {
  section(`Suggest partner links for the ${users.length} "${LEGACY_ROLE}" accounts`)
  // How many legacy accounts share each domain: a domain many people use says little about which partner they're with.
  const domainCount = new Map()
  for (const u of users) {
    const d = emailDomain(u.email)
    if (d) domainCount.set(d, (domainCount.get(d) ?? 0) + 1)
  }
  const rows = []
  for (const u of [...users].sort((a, b) => (a.email ?? '').localeCompare(b.email ?? ''))) {
    const d = emailDomain(u.email)
    const found = new Map() // partner id → suggestion; the strongest reason wins
    const add = (p, reason, link, roleName, why) => {
      if (!found.has(p.id)) found.set(p.id, { p, reason, link, role: roleName, why })
    }
    for (const p of partners) if (p.owner === u.id) add(p, 'owner', 'yes', 'owner', 'created the partner row')
    for (const p of partners) if (p.email && u.email && p.email.trim().toLowerCase() === u.email.toLowerCase()) add(p, 'email', 'yes', 'owner', 'same email as the partner')
    if (d && !GENERIC_DOMAINS.has(d)) {
      const domainPartners = partners.filter((p) => [host(p.website), emailDomain(p.email)].filter(Boolean).some((x) => sameSite(x, d)))
      for (const p of domainPartners) {
        const shared = domainCount.get(d) > 3 || domainPartners.length > 1
        add(p, 'domain', '', 'editor', shared ? `${d} is shared (${domainCount.get(d)} people, ${domainPartners.length} partners): check` : `email domain ${d}`)
      }
    }
    const base = { user_email: u.email, user_name: fullName(u), user_status: u.status, last_sign_in: u.last_access?.slice(0, 10) ?? 'never', user_id: u.id }
    if (!found.size) {
      rows.push({ ...base, link: '', role: 'editor', partner_id: '', partner: '', reason: 'none', note: 'no match: fill partner_id to link by hand' })
      continue
    }
    for (const s of found.values()) {
      const existing = linkOf(u.id, s.p.id)
      const skip = u.status !== 'active' ? `account is ${u.status}: will be skipped` : null
      rows.push({
        ...base,
        link: existing?.status === 'active' || skip ? '' : s.link,
        role: existing?.role ?? s.role,
        partner_id: s.p.id,
        partner: s.p.partner,
        reason: s.reason,
        note: existing ? `already linked (${existing.status})` : (skip ?? s.why),
      })
    }
  }
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(','))].join('\n') + '\n')

  const people = new Set(rows.filter((r) => r.partner_id).map((r) => r.user_id))
  const yes = rows.filter((r) => r.link === 'yes')
  const unlinkedPartners = partners.filter((p) => !rows.some((r) => String(r.partner_id) === String(p.id) && (r.link === 'yes' || r.note.startsWith('already'))) && !links.some((l) => l.partner === p.id && l.status === 'active'))
  console.log(`  ${rows.length} rows: ${yes.length} pre-approved (owner or same email), ${rows.filter((r) => r.reason === 'domain').length} domain matches to check, ${rows.filter((r) => r.reason === 'none').length} people with no match`)
  console.log(`  ${people.size} of ${users.length} people have at least one suggestion`)
  console.log(`  partners nobody would be linked to yet: ${unlinkedPartners.length} (${unlinkedPartners.map((p) => p.id).join(', ')})`)
  console.log(`\nWrote ${out}\nReview it (link=yes, role, partner_id), then: node scripts/directus/link-legacy-partners.mjs --file ${out}`)
}

// ── 2–3. apply a reviewed file ───────────────────────────────────────────────
async function applyFile() {
  if (APPLY) await assertAdmin()
  const rows = parseCsv(readFileSync(resolve(file), 'utf8')).filter((r) => r.link?.toLowerCase() === 'yes')
  section(`Link ${rows.length} reviewed rows from ${file}`)
  const userById = new Map(users.map((u) => [u.id, u]))
  const raised = new Set()
  const now = new Date().toISOString()
  for (const r of rows) {
    const u = userById.get(r.user_id) ?? users.find((x) => x.email?.toLowerCase() === r.user_email?.toLowerCase())
    const p = partnerById.get(Number(r.partner_id))
    const roleName = r.role?.toLowerCase()
    const who = `${r.user_email || r.user_id} → ${p ? `${p.id} ${p.partner}` : `partner ${r.partner_id || '?'}`}`
    if (!u) { note(`${who}: not a "${LEGACY_ROLE}" account, skipped (link staff or ST8 Members on /manage/people)`); continue }
    if (!p) { note(`${who}: no such partner, skipped`); continue }
    if (!['owner', 'editor'].includes(roleName)) { note(`${who}: role must be owner or editor (got "${r.role}"), skipped`); continue }
    if (u.status !== 'active') { note(`${who}: account is ${u.status}, skipped`); continue }

    const existing = linkOf(u.id, p.id)
    if (!existing) {
      await write('add', `${who} (${roleName})`, 'POST', '/items/partner_members', { unique_key: `${u.id}:${p.id}`, user: u.id, partner: p.id, role: roleName, status: 'active' })
    } else if (existing.status === 'active') {
      if (existing.role === roleName) same(`${who} (${roleName})`)
      else await write('change', `${who}: role ${existing.role} → ${roleName}`, 'PATCH', `/items/partner_members/${existing.id}`, { role: roleName })
    } else if (existing.status === 'pending') {
      await write('change', `${who}: pending → active (${roleName})`, 'PATCH', `/items/partner_members/${existing.id}`, { status: 'active', role: roleName })
    } else {
      note(`${who}: link was ${existing.status} by staff, left as it is (re-link on /manage/people)`)
      continue
    }

    if (raised.has(u.id)) continue
    raised.add(u.id)
    const m = memberships.find((x) => x.user === u.id)
    if (!m) {
      await write('add', `  ${u.email}: portal membership (contributor)`, 'POST', '/items/memberships', { user: u.id, app: 'portal', role: 'contributor', status: 'active', unique_key: `${u.id}:portal`, joined_at: now, joined_via: 'legacy-link' })
    } else if (m.role === 'member' && m.status === 'active') {
      await write('change', `  ${u.email}: portal membership member → contributor`, 'PATCH', `/items/memberships/${m.id}`, { role: 'contributor' })
    } else if (m.status !== 'active') {
      note(`  ${u.email}: portal membership is ${m.status}, left as it is`)
    } else {
      same(`  ${u.email}: portal membership (${m.role})`)
    }
  }
  summary('link-legacy-partners')
  if (APPLY) console.log('The memberships Flow grants the Portal policies; check one person in the Studio (Users → their policies).')
}
