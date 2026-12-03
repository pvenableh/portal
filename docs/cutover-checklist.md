# Cutover checklist: so-tier.com from the old site to the rebuilt portal

Session 8 of `docs/upgrade-plan.md`. Do the steps in order. "Blocking" means do not switch the domain until it is done.
Nothing in this file has been run: the QA session changed no Vercel setting and nothing in Directus.

The old Nuxt 3 site on `main` is what so-tier.com serves today. The rebuilt site is the `upgrade` branch. Directus
(`manage.so-tier.com`) is production and shared with Industry Insider and Summit, so every Directus step below is
additive and is run by the owner (or with the owner's go-ahead) in one sitting.

## 0. Blocking items at a glance

1. Rotate the four ChamberMaster keys and the Mapbox token (§2). They are in git history.
2. Directus run order steps 0 to 3 (backup, schema, back-fill, access) and the three Flow steps 4a to 4c (§4). Search,
   partner services and every `/manage` screen depend on them.
3. The Vercel environment (§1), above all `DIRECTUS_SERVER_TOKEN`, `NUXT_SESSION_PASSWORD`, `APP_URL`,
   `ST8_ACCESS_SYNC_SECRET`, `KV_REST_API_*`.
4. The server account's missing "submitter required" rule (§4.5).
5. Hide `submitted_by` from the public role (§4.6): not blocking for function, but do it at cutover.
6. Staff content the pages assume (§7): at minimum journeys and the service "need" lines.
7. A preview deployment check, signed in, of the screens QA could not open (§5).

## 1. Vercel environment (project settings, Production and Preview)

Names only. Never paste a value into a ticket, a commit or a chat. Node 22 or later (project setting), framework preset
Nuxt. The build uses the Vercel preset already set in `nuxt.config.ts` (Node, not edge).

| Variable | Where the value comes from | Needed for |
|---|---|---|
| `DIRECTUS_SERVER_TOKEN` | Step 3 of the Directus run order: the static token `portal-access.mjs` puts on the "Portal Server" user (generated with `openssl rand -base64 32`). Set it in Vercel and nowhere else | Sign-in, every `/manage` write, journeys, partner services, podcast episodes, search-miss log, Ask switch |
| `NUXT_SESSION_PASSWORD` | `openssl rand -base64 32`. Changing it later signs everyone out | Session cookie |
| `APP_URL` and `NUXT_PUBLIC_APP_URL` | `https://so-tier.com` | Links in emails, canonical and sitemap origin |
| `ST8_ACCESS_SYNC_SECRET` | Same value as `PORTAL_ACCESS_SYNC_SECRET` used in step 4a | Memberships Flow to `POST /api/auth/sync-access` |
| `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `SENDGRID_FROM_NAME`, `SENDGRID_REPLY_TO` | The ST8 SendGrid account (the values Insider uses, or a new key for the portal) | Reset, welcome and partner-invite emails (no key = logged no-op) |
| `SENDGRID_BCC` | The address(es) to copy, comma-separated | Silent copy of welcome and partner-invite emails, never password resets. The review email's BCC is set in Directus (`PORTAL_REVIEW_BCC`, §4 step 9) |
| `DIRECTUS_AVATAR_FOLDER` | Id of the "Member avatars" Files folder (shared by all ST8 apps) | Avatars |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Vercel Marketplace Upstash integration, the shared "st8" database (added automatically when the integration is connected to this project) | Shared rate limits |
| `MAPBOX_ACCESS_TOKEN` | A **new** public `pk.` token from the Mapbox account (§2), restricted to `https://so-tier.com/*` | Discover, public-investments and partner maps. Build-time; `NUXT_PUBLIC_MAPBOX_ACCESS_TOKEN` overrides it at runtime |
| `NUXT_CHAMBERMASTER_OTSEGO_KEY`, `_CORTLAND_KEY`, `_TOMPKINS_KEY`, `_TIOGA_KEY` | The four **new** keys from each chamber's ChamberMaster account (§2) | Events feeds, until the four chambers' connections exist (§4 step 13); then removed |
| `NUXT_INTEGRATIONS_KEY` | `openssl rand -base64 32`, Production only, kept in the owner's password manager too. Losing it means every stored key is typed in again | Encrypting the API keys organizations enter on /manage/partner/<id>/integrations |
| `INTEGRATIONS_SYNC_SECRET` and `CRON_SECRET` | One value, `openssl rand -base64 32`, set under both names | The Vercel Schedule `integrations-sync` (vercel.json) calling `/api/integrations/sync` every six hours with `Authorization: Bearer <CRON_SECRET>` |
| `ANTHROPIC_API_KEY` | Anthropic console, with a monthly spend limit | Ask SO-TIER. Optional: leave unset and Ask stays off |
| `ST8_DIRECTUS_URL` | `https://manage.southerntier8.org` | Rebuilding So-Tier episodes and the Housing callout. Optional (both are hidden without it) |
| `ST8_DIRECTUS_TOKEN`, `ST8_SITE_URL` | Optional; only if that instance stops allowing public reads (a read-only token) | |
| `NUXT_PUBLIC_FEATURES_REBUILDING` | Leave unset (the owner keeps Rebuilding So-Tier switched off) | |
| `NUXT_MANAGE_FOLDERS_*` | Optional folder ids if the folder names in §4.7 differ | |

Do **not** set `DIRECTUS_TOKEN` (the admin token), `NUXT_DIRECTUS_READ_TOKEN` or anything for `scripts/`.
`.env.example` lists every variable the app reads; it is the reference.

## 2. Rotate what is in git history (blocking)

- **ChamberMaster:** four API keys were hard-coded in the old `server/api/events.js` and `server/api/test.js` and are in
  the history of `main`. In each chamber's ChamberMaster account (Otsego, Cortland, Tompkins, Tioga) revoke the old key
  and issue a new one, then put the new ones in the four `NUXT_CHAMBERMASTER_*` variables. Until the old ones are
  revoked, the history stays usable by anyone with repository access.
- **Mapbox:** the old public token is in history. Create a new `pk.` token, restrict it by URL to so-tier.com (and the
  preview domain while testing), set `MAPBOX_ACCESS_TOKEN`, then delete the old one in the Mapbox account.
- Rewriting history is not needed once the keys are dead, and is not recommended on a shared repository.

## 3. Before touching Directus

- Take the backup: `cd ../insider && node scripts/directus/backup.mjs` (permissions, access, policies, flows snapshot).
- Check Summit's `@hue-studios/st8-layers` tag (`docs/directus/portal-schema.md` §8, item 3) before step 3.

## 4. Directus steps (owner's go-ahead, admin token, one sitting, outside working hours)

Each script is dry-run by default. Run it without `--apply` first and compare with `docs/directus/dry-run/`.

1. `portal-schema.mjs --apply` (collections, fields, relations).
2. `portal-backfill.mjs --apply --slugs` (145 `partners_services` rows and the 44 partner slugs; approve the slugs first,
   decision D3).
3. `portal-access.mjs --apply` with `PORTAL_SERVER_TOKEN` (policies, permissions, the Portal Server user).
4. Deploy the portal to Vercel (preview first, then production), then:
   - **4a** `portal-flows.mjs --app-url https://so-tier.com --apply` (with `PORTAL_ACCESS_SYNC_SECRET`).
     Check `POST https://so-tier.com/api/auth/sync-access` answers 401 without the secret.
     **Done 2026-12-03** with `--app-url https://www.so-tier.com`: the `sync_access_portal` step exists, unlinked, and the
     review Flow exists, inactive. The secret it sends is `ST8_ACCESS_SYNC_SECRET` in the portal's local `.env`; that
     same value is set in Vercel (Production).
     **4b and 4c done 2026-12-03**: the chain is Insider → Summit → portal; re-saving a portal moderator membership granted
     Portal Member + Portal Moderator, and a `[TEST]` featured spot sent to review emailed the moderators (then deleted).
     **Step 8 done 2026-12-03** (the owner set the allow list, incl. `www.so-tier.com` and `southerntiersummit.com`).
   - **4b** the same with `--link-sync`. Change a test membership in the Studio and check the person's policies follow.
   - **4c** the same with `--activate-review`. Send a `[TEST]` item for review and check the moderators' email arrives.
Steps 5, 6, 7 and 11 were done on 2026-12-03 (backup `insider/directus/backups/2026-12-03T14-57-13-275Z` first): the
`_submitted` rule is on the seven Portal Server create rows (a create without `submitted_by` now answers 400), Public reads
`news` and `development_opportunities` through explicit field lists, the Podcasts and Featured folders exist, and the
test rows, test memberships, the test `partner_members` row and the test users' Portal policy grants are gone.

5. **The Portal Server's missing submitter rule** (`docs/accounts.md` §7): its create validation only runs when
   `submitted_by` is sent, so a create without it succeeds. The app always sends it, so this is defence in depth, but fix
   it: change the existing Portal Server create permission rows in the Studio (the script never edits an existing row) so
   the validation also contains `{ submitted_by: { _submitted: true } }`. The exact object is in `docs/accounts.md` §7.
   Re-run `node scripts/manage-probe.mjs --test-env <file>`; the "cannot create without a submitter" check should pass.
6. **Hide `submitted_by` from the public role** (decision D4): in the Studio, give Public explicit field lists on `news`
   and `development_opportunities` that leave `submitted_by` (and `owner` / `user_created` / `user_updated`) out. The
   portal already strips these fields before returning them, so nothing breaks; this closes the direct API. Do it after
   cutover, because the old site reads those collections as Public (check it does not select these fields).
7. In Files, create the folders **Podcasts** and **Featured** (until then those uploads land in the root), and check the
   existing "Events", "News", "Logos", "Development Opportunities" folders exist. Or set `NUXT_MANAGE_FOLDERS_*`.
8. Directus environment: add `https://so-tier.com/auth/accept-invite` to `USER_INVITE_URL_ALLOW_LIST`.
9. Give each moderator a `portal` membership with role `moderator` in the Studio. **Done 2026-12-03**: Jen Gregory and
   Lolene Cornish (both also Directus Administrators) and the developer. The review email BCCs the address in
   `PORTAL_REVIEW_BCC` (set with `portal-flows.mjs`).
10. **The 79 legacy partner accounts.** They keep the `User` role and Studio access. To use `/manage` for their
    organization each needs a `partner_members` row (user, partner, `owner`, `active`, `unique_key` `<user>:<partner>`)
    and a `portal` membership with role `contributor`. Link them on `/manage/people` (it does both), or with
    `scripts/directus/link-legacy-partners.mjs`: run it to write `scripts/directus/out/legacy-partner-links.csv`
    (2026-12-03: 32 links pre-approved from the partner row's creator or a matching email, 49 domain matches to check,
    21 people unmatched, 12 partners with nobody), have staff review it, then `--file <csv>` (dry-run) and `--apply`.
    Decision D6 (moving them off the `User` role) is still open. Tell them: their first sign-in on the new site is with
    the shared ST8 account, and they may need "Forgot password".
    **Partly done 2026-12-03**: the 32 pre-approved links were applied (31 people, 32 partners; each got a `contributor`
    membership with `joined_via: legacy-link`, and the sync granted all 31 Portal Contributor). Still to do: review the
    49 domain matches in the CSV and re-run (linked rows are skipped), link the 21 unmatched people and partners 1, 5, 6,
    9, 10, 11, 14, 16, 17, 20, 21, 22 on `/manage/people`, and tell the 31 linked people they can manage their partner.
11. **Clean up the test rows made during verification** (nothing was deleted by QA; do it in the Studio, and note that
    the app never hard-deletes):
    - `events` ids 732, 733, 734, 735 (verification events).
    - The `portal` `memberships` rows of the three test accounts (member, partner, third; `INSIDER_TEST_MEMBER`,
      `_PARTNER`, `_THIRD` in the test env file) and the one `partner_members` row linking the test partner account.
      Set them to `removed` / delete only after confirming they are the test ones.
    - `[TEST] manage-probe fixture` (draft event) and `[TEST] manage-probe: must be refused (no submitter)` (created
      because of the missing rule in step 5), plus any `[TEST]` rows in `portal_reviews`, `search_misses` and the other
      submission collections. Filter on the title prefix `[TEST]`.
12. **Staff content** (§7).
13. **Partner connections** (`docs/accounts.md` §9), after `portal-integrations.mjs --apply` (done) and with
    `NUXT_INTEGRATIONS_KEY`, `INTEGRATIONS_SYNC_SECRET` and `CRON_SECRET` set and deployed:
    1. Apply the review-email change first, or a first import sends one email per event:
       `node scripts/directus/portal-flows.mjs --app-url https://www.so-tier.com` (dry-run; compare with
       `docs/directus/dry-run/portal-flows-imports.txt`: one change, the recipients step), then the same with `--apply`
       (and `DIRECTUS_ADMIN_TOKEN`, `PORTAL_ACCESS_SYNC_SECRET`).
    2. Check the schedule: Vercel → the project → Schedules shows `integrations-sync` (every six hours, New York time),
       and `POST https://www.so-tier.com/api/integrations/sync` without the secret answers 404.
    3. Enter the four chambers' ChamberMaster connections (Otsego, Cortland, Tompkins, Tioga): each chamber's owner, or
       staff, on /manage/partner/<id>/integrations → Connect → ChamberMaster, association id and the **new** key from §2,
       Test, Save, then Sync now. The 254 events the old import made are matched by their ChamberMaster id, not
       duplicated (`docs/accounts.md` §9, "First import").
    4. Approve each chamber's first batch on /manage/review (Calendar chip → Select → Select all → Approve).
    5. Then retire the four `NUXT_CHAMBERMASTER_*` variables in Vercel and redeploy (the old `/api/chambermaster-events`
       route then answers with no feeds).

## 5. Check on a Vercel preview deployment before promoting

QA could not do these (no sign-in, no Mapbox token, no deployment):

- Sign in as a member, a partner contributor and a moderator and walk `/manage` (profile, submit, edit, review, people,
  upload, return notes). Run `scripts/manage-probe.mjs`.
- Discover, Public investments and a partner page with the real Mapbox token: light and dark, and **the browser console
  clean of CSP violations** (the CSP in `nuxt.config.ts` allows `api.mapbox.com`, `*.tiles.mapbox.com`,
  `events.mapbox.com`, `blob:` workers and images; if the map is blank, a missing host is the first suspect).
- A podcast episode with audio and with a YouTube / Spotify embed, once an episode exists.
- Ask SO-TIER (needs the key and `portal_globals.ask_ai_enabled`).
- `https://<preview>/sitemap.xml` and `/robots.txt` show the production origin (`APP_URL`), and a page's response has no
  `Set-Cookie` while signed out (it would stop the CDN caching it).
- Lighthouse on the deployed home, partners, Discover and a detail page.
- Email (reset, invite) arrives.

## 6. Switch the domain

1. Lower the DNS TTL a day ahead.
2. In Vercel, add `so-tier.com` and `www.so-tier.com` to the new project (or promote the new deployment on the existing
   project if the old site is the same project: see the rollback note below).
3. Merge `upgrade` to `main` only when the owner says so; Vercel's production branch decides what serves.
4. After the switch: load `/`, `/partners?need=site-selection` (13 partners), `/discover-southern-tier`, `/events`,
   `/manage` (redirects to sign in), `/this-does-not-exist` (branded 404), `/sitemap.xml`, `/robots.txt`.
5. Submit `https://so-tier.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools. Check the social card
   with the Facebook sharing debugger (`/icons/og-image.png`).
6. Redirects are in `nuxt.config.ts` (`routeRules`): every old page path still exists; only guessable short names
   redirect (`/discover`, `/news`, `/investments`, `/opportunities`, `/industry`, `/partner`, `/rebuilding`, `/podcast`,
   `/signin`, `/register`). The old `/api/events` (ChamberMaster events merged) is replaced by a route of the same name
   with the Directus events; `/api/hello`, `/api/goodbye` and `/api/test` are gone. Nothing public linked to them.

## 7. Content staff must enter before launch

- **Journeys** (`journeys`): the question tiles on the home page. With none, the home page shows built-in defaults, but
  staff should own the wording (phrases, destination, next step). See `docs/home-and-partners.md`.
- **Service need lines and descriptions** (`partner_categories.need`, `description`, `search_phrases`): all 14 are empty
  today, so the finder and search use built-in phrases (`docs/search-editing-guide.md`).
- **Rebuilding So-Tier copy** (the section is switched off; the copy is needed before the owner turns it on):
  `docs/rebuilding-and-podcasts.md`. No podcast episodes are readable today (the ST8 source is off until
  `ST8_DIRECTUS_URL` is set), so the podcast list is empty.
- **Event counties**: events without a county do not appear under a county filter.
- **Featured spots**: `docs/discover-and-featured.md`.
- **Partner slugs and descriptions** for all 44 partners (slugs are filled by step 2).

## 8. Standing risks to close soon after

- The scripts' `DIRECTUS_TOKEN` (in `insider/.env` and `summit-v2/.env`) is an Administrator token. The owner decided to keep it
  as it is (2026-12-03). It is never deployed (§1).
- Review `NUXT_DIRECTUS_READ_TOKEN` is not set in production (the public role is enough).
- Decide D5 (can the server grant `Portal Moderator`) and D2 (profile edits live immediately) knowingly.

## 9. Rollback

Roll back in this order and stop as soon as the problem is gone.

1. **A bad deploy:** in Vercel, promote the previous production deployment (instant). The old site and the new one read
   the same Directus; nothing in the new site's deploy changes data by itself.
2. **A bad domain switch:** point `so-tier.com` back at the old project/deployment (the old `main` build). Keep it
   deployable until a week after cutover; do not delete the old Vercel project or its env vars.
3. **Directus:** the schema is additive. The old site ignores new collections and fields, and the old public role is
   unchanged except step 4.6 (field lists): if the old site breaks after 4.6, restore Public's full read on `news` and
   `development_opportunities` from the step-0 backup. Flows: switch the review Flow off, and re-point the memberships
   Flow to its previous steps from the snapshot. Do not delete columns, collections or `memberships` rows; the portal
   being off does not need it.
4. **Accounts:** people created during the window keep working accounts (shared with Insider and Summit). Nothing to undo.
5. **Secrets:** if a key leaks, rotate it in its own service, update Vercel, redeploy. `NUXT_SESSION_PASSWORD` rotation
   signs everyone out and voids pending join links.
