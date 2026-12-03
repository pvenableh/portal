// Portal upgrade, step 4: Flows. Run after portal-access.mjs --apply and once the portal is deployed.
//
//   DIRECTUS_TOKEN=… node scripts/directus/portal-flows.mjs --app-url https://so-tier.com                 (dry-run)
//   DIRECTUS_ADMIN_TOKEN=… PORTAL_ACCESS_SYNC_SECRET=… node scripts/directus/portal-flows.mjs --app-url https://so-tier.com --apply
//   … --apply --link-sync          put the portal step into the memberships Flow's chain (once the portal answers)
//   … --apply --unlink-sync        take it out again (rollback; the step itself stays, unreached)
//   … --apply --activate-review    turn the review email on (it is created inactive)
//   … --apply --deactivate-review  turn it off
//   PORTAL_REVIEW_BCC=a@x.com,b@y.com … --apply   set a silent copy on the review email (PORTAL_REVIEW_BCC= clears it)
//
// 1. "ST8 · Reconcile access on memberships" (insider/scripts/directus/memberships-flow.mjs) already calls Insider's
//    /api/auth/sync-access, then Summit's (on success or failure of Insider's). This adds a third request step,
//    `sync_access_portal`, POSTing the same event to the portal's /api/auth/sync-access with the portal's sync secret.
//    The step is created unreached; `--link-sync` points the Summit step's resolve and reject at it, the same pattern
//    Summit used, so a slow or failing portal can never stop Insider's or Summit's call (they run first). Insider's
//    script only rewrites its own step's options when re-run, so it keeps this link.
// 2. "Portal · Email staff when something enters review" (new): on create or update of a reviewable portal item whose
//    payload sets status = in_review, it reads the active portal moderators and admins (memberships) plus
//    portal_globals.review_notify_emails and emails them a link to the review queue. Directus's own mailer, as
//    insider/scripts/directus/reports-flow.mjs does. Created inactive. Events an integration imports (their payload
//    carries `source_integration`; the sync sends it with every write that sets in_review) send no email: a first import
//    would otherwise send one per event. The "recipients" step decides that (a condition step can't: with a missing
//    key it fails `_null`, so hand-made submissions would stop emailing), and a re-run updates that step's code on the
//    existing Flow.
//
// Nothing here deletes a Flow or an operation, or changes Insider's or Summit's request steps' options.

import { api, write, same, note, section, summary, assertAdmin, arg, flag, q, DRY } from './lib.mjs'

const SYNC_FLOW = 'ST8 · Reconcile access on memberships'
const REVIEW_FLOW = 'Portal · Email staff when something enters review'
const STUDIO = 'https://manage.so-tier.com'
const REVIEWABLE = ['events', 'news', 'businesses', 'development_opportunities', 'podcast_shows', 'podcast_episodes', 'promotions']

const appUrl = arg('--app-url')?.replace(/\/$/, '')
if (!appUrl || !/^https:\/\//.test(appUrl)) {
  console.error('Pass --app-url <https://the-portal-origin> (where /api/auth/sync-access and /manage/review live).')
  process.exit(1)
}
const secret = process.env.PORTAL_ACCESS_SYNC_SECRET
if (!DRY && !secret) {
  console.error('--apply needs PORTAL_ACCESS_SYNC_SECRET (the value the portal has as ST8_ACCESS_SYNC_SECRET). Nothing was written.')
  process.exit(1)
}

// Set (even to '') only when the BCC should change; unset leaves the email step's BCC alone.
const reviewBcc = process.env.PORTAL_REVIEW_BCC?.split(',').map((s) => s.trim()).filter(Boolean).join(',')

await assertAdmin()

// ── 1. memberships sync ──────────────────────────────────────────────────────
section(`Flow "${SYNC_FLOW}": add the portal's sync-access call`)
const [syncFlow] = await api('GET', `/flows?limit=1&fields=id,status,operation&filter=${q({ name: { _eq: SYNC_FLOW } })}`)
if (!syncFlow) {
  console.error(`Flow "${SYNC_FLOW}" not found (insider/scripts/directus/memberships-flow.mjs creates it). Nothing was written.`)
  process.exit(1)
}
// The operations' headers hold the other apps' sync secrets: keep only the URL from their options, never print the rest.
const ops = (await api('GET', `/operations?limit=-1&fields=id,key,type,resolve,reject,position_x,position_y,options&filter=${q({ flow: { _eq: syncFlow.id } })}`))
  .map((o) => ({ ...o, options: { url: o.options?.url } }))
// Walk the chain from the Flow's first step, following resolve (the steps link resolve and reject to the same next one).
const chain = []
for (let id = syncFlow.operation; id && !chain.some((o) => o.id === id); ) {
  const op = ops.find((o) => o.id === id)
  if (!op) break
  chain.push(op)
  id = op.resolve ?? op.reject
}
console.log(`  chain today (${syncFlow.status}): ${chain.map((o) => `${o.key} → ${o.options?.url ?? o.type}`).join('  ⇒  ')}`)

const PORTAL_KEY = 'sync_access_portal'
const portalUrl = `${appUrl}/api/auth/sync-access`
let portalOp = ops.find((o) => o.key === PORTAL_KEY)
const last = chain.filter((o) => o.key !== PORTAL_KEY).at(-1)

if (portalOp) {
  if (portalOp.options?.url !== portalUrl) note(`step ${PORTAL_KEY} calls ${portalOp.options?.url}, not ${portalUrl}: left as it is (change it in the Studio, or keep --app-url equal)`)
  else same(`step ${PORTAL_KEY} → ${portalUrl}`)
} else {
  const created = await write('add', `step "${PORTAL_KEY}": POST ${portalUrl} (headers: content-type, x-st8-sync-secret from PORTAL_ACCESS_SYNC_SECRET, x-st8-actor) — not linked yet`, 'POST', '/operations', {
    flow: syncFlow.id,
    name: 'POST sync-access (portal)',
    key: PORTAL_KEY,
    type: 'request',
    position_x: (last?.position_x ?? 19) + 20,
    position_y: last?.position_y ?? 1,
    resolve: null,
    reject: null,
    options: {
      method: 'POST',
      url: portalUrl,
      headers: [
        { header: 'content-type', value: 'application/json' },
        { header: 'x-st8-sync-secret', value: secret ?? '<PORTAL_ACCESS_SYNC_SECRET>' },
        { header: 'x-st8-actor', value: '{{$accountability.user}}' },
      ],
      body: '{{$trigger}}',
    },
  })
  portalOp = { id: created?.id ?? `<${PORTAL_KEY}>`, key: PORTAL_KEY }
}

const linked = chain.some((o) => o.key === PORTAL_KEY)
if (flag('--link-sync')) {
  if (linked) same(`${PORTAL_KEY} is in the chain`)
  else if (!last) note('the Flow has no steps to link after: nothing linked')
  else if (last.resolve || last.reject) note(`the last step ${last.key} already points somewhere else: nothing linked, check the Flow by hand`)
  else await write('change', `link: ${last.key}.resolve and .reject → ${PORTAL_KEY} (runs after ${last.key}, whether it succeeds or fails)`, 'PATCH', `/operations/${last.id}`, { resolve: portalOp.id, reject: portalOp.id })
} else if (flag('--unlink-sync')) {
  const before = chain[chain.findIndex((o) => o.key === PORTAL_KEY) - 1]
  if (!linked || !before) same(`${PORTAL_KEY} is not in the chain`)
  else await write('change', `unlink: ${before.key}.resolve and .reject → null`, 'PATCH', `/operations/${before.id}`, { resolve: null, reject: null })
} else {
  console.log(`  ${linked ? `${PORTAL_KEY} is linked.` : `not linked (pass --link-sync once ${appUrl} answers /api/auth/sync-access).`}`)
}

// ── 2. review email ──────────────────────────────────────────────────────────
section(`Flow "${REVIEW_FLOW}"`)
const reviewStatus = flag('--activate-review') ? 'active' : 'inactive'
const reviewFlow = {
  name: REVIEW_FLOW,
  icon: 'fact_check',
  color: '#2ECDA7',
  description: 'Emails active portal moderators and admins (memberships) and portal_globals.review_notify_emails when a portal submission is set to in_review. Created by portal/scripts/directus/portal-flows.mjs.',
  status: reviewStatus,
  trigger: 'event',
  accountability: 'all',
  options: { type: 'action', scope: ['items.create', 'items.update'], collections: REVIEWABLE },
}
const LABELS = { events: 'event', news: 'story', businesses: 'business listing', development_opportunities: 'opportunity', podcast_shows: 'podcast', podcast_episodes: 'podcast episode', promotions: 'featured spot' }

// Built last-to-first so each step can point at the next.
const operations = [
  {
    key: 'entered_review',
    name: 'Did it enter review?',
    type: 'condition',
    position_x: 19,
    position_y: 1,
    // Only the fields that changed are in an update's payload, so this is true exactly when status was set to in_review.
    options: { filter: { $trigger: { payload: { status: { _eq: 'in_review' } } } } },
  },
  {
    key: 'moderators',
    name: 'Read portal moderators',
    type: 'item-read',
    position_x: 37,
    position_y: 1,
    options: {
      collection: 'memberships',
      permissions: '$full',
      emitEvents: false,
      query: { filter: { app: { _eq: 'portal' }, role: { _in: ['moderator', 'admin'] }, status: { _eq: 'active' } }, fields: ['user.email', 'user.status'], limit: -1 },
    },
  },
  {
    key: 'globals',
    name: 'Read extra addresses',
    type: 'item-read',
    position_x: 55,
    position_y: 1,
    options: { collection: 'portal_globals', permissions: '$full', emitEvents: false, query: { fields: ['review_notify_emails'] } },
  },
  {
    key: 'recipients',
    name: 'Address it',
    type: 'exec',
    position_x: 73,
    position_y: 1,
    options: {
      code: [
        'module.exports = async function (data) {',
        '  const t = data.$trigger || {}',
        '  // Imported by a partner integration (the portal sync): staff review those as a batch, no email per event.',
        '  const imported = !!(t.payload && t.payload.source_integration)',
        '  const rows = Array.isArray(data.moderators) ? data.moderators : []',
        "  const g = Array.isArray(data.globals) ? data.globals[0] : data.globals",
        '  const extra = g && Array.isArray(g.review_notify_emails) ? g.review_notify_emails : []',
        "  const to = [...new Set([...rows.filter((m) => m.user && m.user.status === 'active' && m.user.email).map((m) => m.user.email), ...extra].filter((e) => typeof e === 'string' && e.includes('@')))]",
        `  const labels = ${JSON.stringify(LABELS)}`,
        '  const what = labels[t.collection] || t.collection',
        '  const keys = t.keys || (t.key !== undefined ? [t.key] : [])',
        '  const title = (t.payload && (t.payload.title || t.payload.company || t.payload.partner)) || ""',
        `  const queue = '${appUrl}/manage/review'`,
        `  const studio = '${STUDIO}/admin/content/' + t.collection + '/' + keys[0]`,
        '  return {',
        '    send: !imported && to.length > 0 && keys.length > 0,',
        '    to,',
        "    subject: 'Portal review: a ' + what + ' is waiting' + (title ? ' (' + String(title).slice(0, 80) + ')' : ''),",
        "    lead: 'A **' + what + '**' + (title ? ' — ' + String(title).slice(0, 120) : '') + ' was submitted for review on the SO-TIER portal.',",
        '    queue,',
        '    studio,',
        '  }',
        '}',
      ].join('\n'),
    },
  },
  { key: 'send', name: 'Anyone to tell?', type: 'condition', position_x: 91, position_y: 1, options: { filter: { recipients: { send: { _eq: true } } } } },
  {
    key: 'email',
    name: 'Email staff',
    type: 'mail',
    position_x: 109,
    position_y: 1,
    options: {
      to: '{{recipients.to}}',
      subject: '{{recipients.subject}}',
      type: 'markdown',
      body: ['{{recipients.lead}}', '', 'Review it: {{recipients.queue}}', '', 'In the Studio: {{recipients.studio}}'].join('\n'),
      ...(reviewBcc ? { bcc: reviewBcc } : {}),
    },
  },
]

const [existingReview] = await api('GET', `/flows?limit=1&fields=id,status,operation&filter=${q({ name: { _eq: REVIEW_FLOW } })}`)
if (flag('--deactivate-review')) {
  if (!existingReview) note('no review Flow to deactivate')
  else await write('change', `review Flow ${existingReview.id}: status → inactive`, 'PATCH', `/flows/${existingReview.id}`, { status: 'inactive' })
} else if (!existingReview) {
  const created = await write('add', `Flow "${REVIEW_FLOW}" (${reviewStatus}) on ${REVIEWABLE.join(', ')} create/update`, 'POST', '/flows', reviewFlow)
  let next = null
  for (const op of [...operations].reverse()) {
    const made = await write('add', `  step "${op.key}" (${op.type})`, 'POST', '/operations', { ...op, flow: created?.id ?? '<flow>', resolve: next })
    next = made?.id ?? `<${op.key}>`
  }
  await write('change', '  link the first step', 'PATCH', `/flows/${created?.id ?? '<flow>'}`, { operation: next })
} else {
  same(`Flow "${REVIEW_FLOW}" (${existingReview.status})`)
  const have = await api('GET', `/operations?limit=-1&fields=key&filter=${q({ flow: { _eq: existingReview.id } })}`)
  const missingSteps = operations.filter((op) => !have.some((o) => o.key === op.key)).map((o) => o.key)
  // PORTAL_REVIEW_BCC (comma-separated) puts a silent copy of every review email on the existing email step.
  if (reviewBcc !== undefined) {
    const [emailOp] = await api('GET', `/operations?limit=1&fields=id,options&filter=${q({ _and: [{ flow: { _eq: existingReview.id } }, { key: { _eq: 'email' } }] })}`)
    if (!emailOp) note('no "email" step to set the BCC on')
    else if ((emailOp.options?.bcc ?? '') === reviewBcc) same(`email step BCC (${reviewBcc || 'none'})`)
    else {
      const { bcc: _old, ...rest } = emailOp.options ?? {}
      await write('change', `email step BCC → ${reviewBcc || 'none'}`, 'PATCH', `/operations/${emailOp.id}`, { options: { ...rest, ...(reviewBcc ? { bcc: reviewBcc } : {}) } })
    }
  }
  // The "recipients" step's code: brought up to date when it differs (today: the skip for imported events).
  const recipients = operations.find((op) => op.key === 'recipients')
  const [recipientsOp] = await api('GET', `/operations?limit=1&fields=id,options&filter=${q({ _and: [{ flow: { _eq: existingReview.id } }, { key: { _eq: 'recipients' } }] })}`)
  if (!recipientsOp) note('no "recipients" step to update')
  else if ((recipientsOp.options?.code ?? '') === recipients.options.code) same('recipients step code')
  else {
    const was = recipientsOp.options?.code ?? ''
    const why = was.includes('source_integration') ? 'differs from the definition' : 'skip events imported by an integration (payload has source_integration)'
    await write('change', `recipients step code: ${why}`, 'PATCH', `/operations/${recipientsOp.id}`, { options: { ...recipientsOp.options, code: recipients.options.code } })
    const before = was.split('\n')
    const after = recipients.options.code.split('\n')
    for (const line of before.filter((l) => !after.includes(l))) console.log(`      - ${line.trim()}`)
    for (const line of after.filter((l) => !before.includes(l))) console.log(`      + ${line.trim()}`)
  }
  if (missingSteps.length) note(`its steps differ from the definition (missing: ${missingSteps.join(', ')}): left as it is; rebuild it in the Studio or delete it and re-run`)
  if (flag('--activate-review') && existingReview.status !== 'active') await write('change', `review Flow: status → active`, 'PATCH', `/flows/${existingReview.id}`, { status: 'active' })
}

summary('portal-flows')
