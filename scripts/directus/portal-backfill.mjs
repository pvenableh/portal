// Portal upgrade, step 2: data back-fill. Run after portal-schema.mjs --apply.
//
//   DIRECTUS_TOKEN=… node scripts/directus/portal-backfill.mjs                 (dry-run: services)
//   DIRECTUS_TOKEN=… node scripts/directus/portal-backfill.mjs --slugs         (dry-run: services + slugs)
//   DIRECTUS_ADMIN_TOKEN=… node scripts/directus/portal-backfill.mjs --apply [--slugs]
//
// 1. partners_services: one row per (partner, service) found in partners.service_one…service_four, keyed
//    "<partner id>:<category id>" so a re-run adds only what is missing. The four fields are read, never written: they
//    stay as they are until cutover, so the live site and anything else reading them keep working.
// 2. --slugs (optional): every partner's `slug` is empty today, and the new partner pages need one. Fills only empty
//    slugs, from the partner's name, unique across partners. A slug that is already set is never changed.
//
// It only ever adds rows to partners_services and fills empty partners.slug values.

import { api, write, same, note, section, summary, assertAdmin, flag, DRY } from './lib.mjs'

await assertAdmin()

const SERVICE_FIELDS = ['service_one', 'service_two', 'service_three', 'service_four']
const partners = await api('GET', `/items/partners?limit=-1&sort=id&fields=${['id', 'partner', 'slug', 'status', ...SERVICE_FIELDS].join(',')}`)
const categories = new Map((await api('GET', '/items/partner_categories?limit=-1&fields=id,name,status')).map((c) => [c.id, c]))

// ── 1. partners_services ─────────────────────────────────────────────────────
section('partners_services from service_one…service_four')
const junctionExists = !!(await api('GET', '/collections/partners_services', undefined, { allow404: true }))
if (!junctionExists) note('partners_services does not exist yet (portal-schema.mjs adds it); planning against an empty junction')
const existingKeys = new Set(
  junctionExists ? (await api('GET', '/items/partners_services?limit=-1&fields=unique_key')).map((r) => r.unique_key) : [],
)

const rows = []
let skipped = 0
for (const p of partners) {
  const services = []
  SERVICE_FIELDS.forEach((fld, i) => {
    const cat = p[fld]
    if (!cat) return
    if (!categories.has(cat)) {
      note(`partner ${p.id} ${fld} points at a missing category ${cat}: skipped`)
      skipped++
      return
    }
    const unique_key = `${p.id}:${cat}`
    if (services.some((s) => s.unique_key === unique_key)) return // the same service picked twice
    services.push({ unique_key, partners_id: p.id, partner_categories_id: cat, sort: i + 1 })
  })
  const missing = services.filter((s) => !existingKeys.has(s.unique_key))
  if (!missing.length) {
    if (services.length) same(`partner ${p.id} ${p.partner}: ${services.length} services`)
    continue
  }
  rows.push(...missing)
  console.log(`  + partner ${p.id} ${p.partner}: ${missing.map((s) => categories.get(s.partner_categories_id).name).join(', ')}`)
}
if (rows.length) {
  // One request for all rows. Directus runs a batch create in one transaction, so it is all or nothing.
  await write('add', `${rows.length} partners_services rows for ${new Set(rows.map((r) => r.partners_id)).size} partners`, 'POST', '/items/partners_services', rows)
}
console.log(`  partners: ${partners.length}, service links to add: ${rows.length}, already there: ${existingKeys.size}, skipped: ${skipped}`)

// ── 2. slugs (optional) ──────────────────────────────────────────────────────
section(`partners.slug for partners without one${flag('--slugs') ? '' : ' (pass --slugs to include)'}`)
const slugify = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')

const taken = new Set(partners.map((p) => p.slug).filter(Boolean))
const toSlug = partners.filter((p) => !p.slug)
for (const p of toSlug) {
  const base = slugify(p.partner) || `partner-${p.id}`
  let slug = base
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
  taken.add(slug)
  if (!flag('--slugs')) continue
  // Guarded by the filter too: if someone set a slug since this script read it, the PATCH matches nothing.
  await write('change', `partner ${p.id} ${p.partner}: slug → ${slug}`, 'PATCH', '/items/partners', {
    query: { filter: { _and: [{ id: { _eq: p.id } }, { _or: [{ slug: { _null: true } }, { slug: { _empty: true } }] }] } },
    data: { slug },
  })
}
if (!flag('--slugs')) console.log(`  ${toSlug.length} partners have no slug (not planned: --slugs not passed)`)
if (DRY && flag('--slugs')) note('the PATCH uses a filter, so a slug set in the Studio after this run is never overwritten')

summary('portal-backfill')
