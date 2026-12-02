// Permission probe for /manage (docs/accounts.md, "Checking permissions"), after Insider's member-probe.mjs.
//
// Signs in to Directus as the dedicated test accounts and checks what the portal policies let each one do:
//
//   - a member reads only their own unpublished items, can't read portal_reviews or other people's partner links,
//     and can't write anything directly (writes go through the portal server);
//   - a contributor reads nothing unpublished of any other partner. Reading its own partner's drafts submitted by a
//     colleague through the `$FOLLOW(partner_members, partner)` rule is denied by Directus today; that's reported as
//     KNOWN, because /manage reads those through the Portal Server account after its own check;
//   - the Portal Server account can't update a reviewable item without saying its status (`_submitted`), and can't
//     create one without a submitter.
//
// Fixture: one `[TEST] manage-probe fixture` draft event, submitted by the THIRD test account and linked to the
// partner the PARTNER test account belongs to (if any). It's created once with the Portal Server token and reused on
// later runs; it stays a draft and is never deleted (list it for cleanup). Every other write the probe tries must be
// refused; if one isn't, it says so and exits 1, and later runs report that row instead of creating another. Prints
// results only, never a password or token.
//
//   node scripts/manage-probe.mjs --test-env /path/to/insider/.env
//
// Reads DIRECTUS_URL and DIRECTUS_SERVER_TOKEN from the portal's .env, and INSIDER_TEST_{MEMBER,PARTNER,THIRD}_{EMAIL,
// PASSWORD} from --test-env. The test accounts need a portal membership (sign them in to the portal once); the
// contributor checks need an active partner_members row for PARTNER (see docs/accounts.md).
//
// Not checked here, because a failure would publish something: that Portal Server can't set `published`. Pass
// --try-publish to try it on the fixture anyway (a [TEST] draft dated in the past; reverted at once if it goes through).

import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const arg = (name) => {
  const i = argv.indexOf(name)
  return i > -1 ? argv[i + 1] : undefined
}

function loadEnv(file) {
  if (!file || !existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m || process.env[m[1]] !== undefined) continue
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
// The portal's .env first, so its DIRECTUS_SERVER_TOKEN wins over Insider's of the same name.
loadEnv(resolve(ROOT, '.env'))
const testEnv = arg('--test-env')
if (!testEnv || !existsSync(testEnv)) {
  console.error('Pass --test-env <file> with the INSIDER_TEST_* keys.')
  process.exit(1)
}
for (const line of readFileSync(testEnv, 'utf8').split('\n')) {
  const m = line.match(/^\s*(INSIDER_TEST_[A-Z_]+)\s*=\s*(.*)\s*$/)
  if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}

const URL_ = (process.env.DIRECTUS_URL || 'https://manage.so-tier.com').replace(/\/$/, '')
const SERVER = process.env.DIRECTUS_SERVER_TOKEN
if (!SERVER) {
  console.error('DIRECTUS_SERVER_TOKEN (the Portal Server token) is not set in the portal .env.')
  process.exit(1)
}

const q = (v) => encodeURIComponent(JSON.stringify(v))
const call = (token, method, path, body) =>
  fetch(URL_ + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }))
const data = (r) => (Array.isArray(r.body?.data) ? r.body.data : [])

async function signIn(key) {
  const email = process.env[`INSIDER_TEST_${key}_EMAIL`]
  const password = process.env[`INSIDER_TEST_${key}_PASSWORD`]
  if (!email || !password) return null
  const r = await fetch(`${URL_}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, mode: 'json' }),
  })
  if (!r.ok) {
    console.log(`SKIP  ${key.toLowerCase()} account: sign-in failed (${r.status})`)
    return null
  }
  const token = (await r.json()).data.access_token
  const { id } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
  return { key: key.toLowerCase(), id, token, as: (m, p, b) => call(token, m, p, b) }
}

let failures = 0
const check = (label, ok, detail) => {
  if (!ok) failures++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`)
}
const skip = (label) => console.log(`SKIP  ${label}`)
const known = (label, detail) => console.log(`KNOWN ${label}  (${detail})`)
const refused = (r) => [400, 401, 403].includes(r.status)
const created = []

const REVIEWABLE = ['events', 'news', 'businesses', 'development_opportunities', 'podcast_episodes', 'promotions']
const PARTNER_LINKED = ['events', 'news', 'podcast_episodes', 'promotions']

const [member, partner, third] = await Promise.all(['MEMBER', 'PARTNER', 'THIRD'].map(signIn))
if (!member || !third) {
  console.error('The MEMBER and THIRD test accounts must sign in.')
  process.exit(1)
}

// Who's who: portal roles and the PARTNER account's active partner links, read as the Portal Server.
const ids = [member, partner, third].filter(Boolean).map((a) => a.id)
const memberships = data(
  await call(SERVER, 'GET', `/items/memberships?fields=user,role,status&limit=-1&filter=${q({ app: { _eq: 'portal' }, user: { _in: ids } })}`),
)
const roleOf = (a) => memberships.find((m) => m.user === a?.id)?.role ?? 'none'
const links = partner
  ? data(
      await call(SERVER, 'GET', `/items/partner_members?fields=partner&limit=-1&filter=${q({ user: { _eq: partner.id }, status: { _eq: 'active' } })}`),
    ).map((l) => Number(l.partner))
  : []
for (const a of [member, partner, third].filter(Boolean)) console.log(`${a.key}: portal role ${roleOf(a)}`)
console.log(`partner account's active partner links: ${links.length ? links.join(', ') : 'none'}\n`)

// The fixture: reuse, else create (Portal Server, draft, submitted by THIRD).
const fixtureTitle = '[TEST] manage-probe fixture'
let [fixture] = data(
  await call(SERVER, 'GET', `/items/events?fields=id,title,status,partner,submitted_by&limit=1&filter=${q({ title: { _eq: fixtureTitle } })}`),
)
if (!fixture) {
  const r = await call(SERVER, 'POST', '/items/events?fields=id,title,status,partner,submitted_by', {
    title: fixtureTitle,
    date: '2020-01-01',
    status: 'draft',
    submitted_by: third.id,
    partner: links[0] ?? null,
    description: '<p>Created by portal/scripts/manage-probe.mjs. Safe to delete.</p>',
  })
  if (r.status !== 200) {
    console.error(`Couldn't create the fixture (${r.status}): ${r.body?.errors?.[0]?.message ?? ''}`)
    process.exit(1)
  }
  fixture = r.body.data
  created.push(`events ${fixture.id}`)
}
console.log(`fixture: events ${fixture.id} (${fixture.status}, partner ${fixture.partner ?? 'none'})\n`)
if (fixture.status !== 'draft') check('the fixture is still a draft', false, fixture.status)

// ── member ──
console.log('Member')
if (roleOf(member) === 'none') skip('member checks need a portal membership: sign the member in to the portal once')
for (const c of REVIEWABLE) {
  const r = await member.as('GET', `/items/${c}?fields=id,submitted_by,status&limit=-1&filter=${q({ status: { _neq: 'published' } })}`)
  const foreign = data(r).filter((row) => row.submitted_by !== member.id)
  check(`reads only its own unpublished ${c}`, foreign.length === 0, `${foreign.length} of others' visible, status ${r.status}`)
}
const fx = await member.as('GET', `/items/events/${fixture.id}?fields=id`)
check('cannot read another person’s draft by id', fx.status === 403 || fx.status === 404 || !fx.body?.data, `status ${fx.status}`)
const reviews = await member.as('GET', '/items/portal_reviews?limit=5&fields=id')
check('cannot read portal_reviews', refused(reviews) || data(reviews).length === 0, `status ${reviews.status}`)
// The member rule doesn't expose `user`, so compare with what the server sees for this person.
const pm = await member.as('GET', '/items/partner_members?limit=-1&fields=id')
const ownLinks = new Set(
  data(await call(SERVER, 'GET', `/items/partner_members?fields=id&limit=-1&filter=${q({ user: { _eq: member.id } })}`)).map((l) => l.id),
)
const otherLinks = data(pm).filter((l) => !ownLinks.has(l.id))
check('reads no one else’s partner links', otherLinks.length === 0, `${otherLinks.length} visible, status ${pm.status}`)
const memberCreateTitle = '[TEST] manage-probe: must be refused'
const [memberOrphan] = data(
  await call(SERVER, 'GET', `/items/events?fields=id&limit=1&filter=${q({ title: { _eq: memberCreateTitle } })}`),
)
if (memberOrphan) {
  check('cannot create items directly', false, `not retried: events ${memberOrphan.id} from an earlier run went through`)
} else {
  const mCreate = await member.as('POST', '/items/events', {
    title: memberCreateTitle,
    date: '2020-01-01',
    status: 'draft',
    submitted_by: member.id,
  })
  if (mCreate.status === 200) created.push(`events ${mCreate.body?.data?.id} (member create that should have been refused)`)
  check('cannot create items directly', refused(mCreate), `status ${mCreate.status}`)
}
const mPatch = await member.as('PATCH', `/items/events/${fixture.id}`, { status: 'draft' })
check('cannot update another person’s item', refused(mPatch) || mPatch.status === 404, `status ${mPatch.status}`)
const mPub = await member.as('PATCH', `/items/events/${fixture.id}`, { status: 'published' })
check('cannot publish', refused(mPub) || mPub.status === 404, `status ${mPub.status}`)
const mLink = await member.as('POST', '/items/partner_members', { user: member.id, partner: links[0] ?? 1, role: 'owner', status: 'active' })
if (mLink.status === 200) created.push(`partner_members ${mLink.body?.data?.id} (should have been refused)`)
check('cannot link itself to a partner', refused(mLink), `status ${mLink.status}`)

// ── third (the fixture's submitter) ──
console.log('\nSubmitter')
if (roleOf(third) === 'none') skip('submitter check needs a portal membership for THIRD')
else {
  const own = await third.as('GET', `/items/events/${fixture.id}?fields=id,status`)
  check('reads its own draft (submitted_by rule)', own.status === 200 && own.body?.data?.id === fixture.id, `status ${own.status}`)
}

// ── contributor ──
console.log('\nContributor')
if (!partner) skip('contributor checks: INSIDER_TEST_PARTNER_* not set or sign-in failed')
else if (!links.length || roleOf(partner) !== 'contributor')
  skip(`contributor checks need PARTNER linked to a partner with a contributor membership (role ${roleOf(partner)}, ${links.length} links)`)
else {
  if (fixture.partner && links.includes(Number(fixture.partner))) {
    // Known: the $FOLLOW rule doesn't give this read to the contributor's own token (Directus answers 403). The app
    // doesn't rely on it: /manage reads a partner's items through the Portal Server account after its own check
    // (partnerItemsFilter, canEditRow). Reported, not counted as a failure; it says so if Directus starts allowing it.
    const r = await partner.as('GET', `/items/events/${fixture.id}?fields=id,status,partner`)
    if (r.status === 200 && r.body?.data?.id === fixture.id)
      console.log('PASS  reads its partner’s draft submitted by someone else ($FOLLOW)')
    else
      known('reads its partner’s draft submitted by someone else ($FOLLOW)', `status ${r.status}: denied by Directus, the app reads through the server account`)
  } else skip('the fixture isn’t linked to the contributor’s partner (it was created before the link); $FOLLOW read not checked')
  for (const c of PARTNER_LINKED) {
    const r = await partner.as('GET', `/items/${c}?fields=id,partner,submitted_by&limit=-1&filter=${q({ status: { _neq: 'published' } })}`)
    const stray = data(r).filter((row) => row.submitted_by !== partner.id && !links.includes(Number(row.partner)))
    check(`reads no other partner’s unpublished ${c}`, stray.length === 0, `${stray.length} visible, status ${r.status}`)
  }
  const dev = await partner.as(
    'GET',
    `/items/development_opportunities?fields=id,submitted_by,partners.partners_id&limit=-1&filter=${q({ status: { _neq: 'published' } })}`,
  )
  const strayDev = data(dev).filter(
    (row) => row.submitted_by !== partner.id && !(row.partners ?? []).some((p) => links.includes(Number(p.partners_id))),
  )
  check('reads no other partner’s unpublished opportunities', strayDev.length === 0, `${strayDev.length} visible`)
  const team = await partner.as('GET', '/items/partner_members?fields=id,partner&limit=-1')
  const strayTeam = data(team).filter((l) => !links.includes(Number(l.partner)))
  check('reads only its own partners’ people', strayTeam.length === 0, `${strayTeam.length} visible`)
  const cPatch = await partner.as('PATCH', `/items/partners/${links[0]}`, { phone: null })
  check('cannot edit its partner directly (only through the portal)', refused(cPatch), `status ${cPatch.status}`)
  const cDraft = await partner.as('PATCH', `/items/events/${fixture.id}`, { status: 'in_review' })
  check('cannot change its partner’s items directly', refused(cDraft) || cDraft.status === 404, `status ${cDraft.status}`)
}

// ── Portal Server ──
console.log('\nPortal Server')
const noStatus = await call(SERVER, 'PATCH', `/items/events/${fixture.id}`, { title: fixtureTitle })
check('cannot update without saying the status (_submitted)', refused(noStatus), `status ${noStatus.status}`)
const withStatus = await call(SERVER, 'PATCH', `/items/events/${fixture.id}?fields=id,status`, { title: fixtureTitle, status: 'draft' })
check('can update with a draft status (no change)', withStatus.status === 200, `status ${withStatus.status}`)
// If an earlier run's create went through, its row is still there: report that instead of making another one.
const noSubmitterTitle = '[TEST] manage-probe: must be refused (no submitter)'
const [orphan] = data(
  await call(SERVER, 'GET', `/items/events?fields=id&limit=1&filter=${q({ title: { _eq: noSubmitterTitle } })}`),
)
if (orphan) {
  check('cannot create without a submitter', false, `not retried: events ${orphan.id} from an earlier run went through`)
} else {
  const noSubmitter = await call(SERVER, 'POST', '/items/events?fields=id', {
    title: noSubmitterTitle,
    date: '2020-01-01',
    status: 'draft',
  })
  if (noSubmitter.status === 200) created.push(`events ${noSubmitter.body?.data?.id} (server create that should have been refused)`)
  check('cannot create without a submitter', refused(noSubmitter), `status ${noSubmitter.status}`)
}
const bad = await call(SERVER, 'PATCH', `/items/events/${fixture.id}`, { status: 'not-a-status' })
check('cannot set an unknown status', refused(bad), `status ${bad.status}`)
if (argv.includes('--try-publish')) {
  const pub = await call(SERVER, 'PATCH', `/items/events/${fixture.id}`, { status: 'published' })
  if (pub.status === 200) await call(SERVER, 'PATCH', `/items/events/${fixture.id}`, { status: 'draft' })
  check('cannot publish', refused(pub), `status ${pub.status}${pub.status === 200 ? ', reverted to draft' : ''}`)
} else skip('publish refusal (pass --try-publish)')

console.log(`\n${failures ? `${failures} check(s) failed` : 'All checks passed'}.`)
if (created.length) console.log(`Rows created this run: ${created.join('; ')}`)
process.exit(failures ? 1 : 0)
