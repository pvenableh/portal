# Portal Directus changes: schema, access and Flows

Status: **written and dry-run only, 2026-12-02.** Nothing has been applied to `manage.so-tier.com`. Applying needs an admin token and the owner's go-ahead (`docs/upgrade-plan.md` §7, decision 1), because Insider and Summit share the instance.

This is session 1 of the upgrade (`docs/upgrade-plan.md` §5, with the account model in §4). The scripts are in `scripts/directus/`. The full dry-run output is in `docs/directus/dry-run/`.

## Contents

1. [Run order](#1-run-order)
2. [Data model](#2-data-model)
3. [Review statuses](#3-review-statuses)
4. [Access](#4-access)
5. [Flows](#5-flows)
6. [What each script changes, and how to roll it back](#6-what-each-script-changes-and-how-to-roll-it-back)
7. [Risks to Insider and Summit](#7-risks-to-insider-and-summit)
8. [What could not be verified](#8-what-could-not-be-verified)
9. [Changes to the plan](#9-changes-to-the-plan)
10. [Decisions before `--apply`](#10-decisions-before---apply)
11. [Dry-run results](#11-dry-run-results)

## How the scripts behave

All four scripts share `scripts/directus/lib.mjs`. They need Node 22 or later and have no dependencies.

- **Dry-run is the default.** Without `--apply`, a script sends only GET requests. `lib.mjs` refuses any other method before it reaches the network. The script reads the live schema and prints a diff: `+` means added, `~` means changed, `!` means a note, and `=` means already in place (shown with `--verbose`).
- **Writing needs `--apply` and `DIRECTUS_ADMIN_TOKEN`.** The script checks that the token belongs to an administrator before its first write.
- **Additive only.** `lib.mjs` refuses DELETE in every mode. The scripts never drop, rename or retype a field or collection. They never edit an existing permission row, policy, role or `app_role_policies` row. If an existing row differs from the definition, the script reports it with `!` and leaves it alone.
- **Idempotent.** Everything is matched by name or by a `unique_key`, so a re-run adds only what is missing. A run that fails halfway can be run again.
- **Tokens stay out of the repo.** Values are read from the environment, or from a git-ignored `.env` at the repo root, or from `--env-file <path>`. The scripts never write a token or secret anywhere. The memberships Flow's request headers hold Insider's and Summit's sync secrets, so `portal-flows.mjs` keeps only the URL from them and never prints the rest.

## 1. Run order

Take a backup first, using Insider's `scripts/directus/backup.mjs`. Its snapshot of permissions, access, policies and flows is the rollback reference for everything below.

| # | Command | When |
|---|---|---|
| 0 | `cd ../insider && node scripts/directus/backup.mjs` | Right before step 1 |
| 1 | `DIRECTUS_ADMIN_TOKEN=… node scripts/directus/portal-schema.mjs --apply` | After sign-off |
| 2 | `DIRECTUS_ADMIN_TOKEN=… node scripts/directus/portal-backfill.mjs --apply --slugs` | Right after step 1. Leave out `--slugs` if decision D3 says no |
| 3 | `DIRECTUS_ADMIN_TOKEN=… PORTAL_SERVER_TOKEN=… node scripts/directus/portal-access.mjs --apply` | After step 1. Generate `PORTAL_SERVER_TOKEN` with `openssl rand -base64 32`, put it in Vercel as `DIRECTUS_SERVER_TOKEN` for the portal, and nowhere else |
| 4a | `DIRECTUS_ADMIN_TOKEN=… PORTAL_ACCESS_SYNC_SECRET=… node scripts/directus/portal-flows.mjs --app-url https://so-tier.com --apply` | Any time after step 3. It creates the portal's sync step, not yet reachable, and the review Flow, switched off |
| 4b | `… portal-flows.mjs --app-url https://so-tier.com --apply --link-sync` | Once the deployed portal answers `POST /api/auth/sync-access` with the same secret (`ST8_ACCESS_SYNC_SECRET` in the portal's env) |
| 4c | `… portal-flows.mjs --app-url https://so-tier.com --apply --activate-review` | Once `/manage/review` exists (session 4) |

Run each step without `--apply` first and compare the output with the dry-run files in `docs/directus/dry-run/`. Session 3 (search) and session 4 (accounts and `/manage`) depend on steps 1 to 3.

## 2. Data model

### Conventions on this instance, and what the scripts follow

| | Older portal collections (`partners`, `events`, `news`) | Newer ones (`partner_categories`, `businesses`, `development_opportunities`, ST8 layer) | New portal collections |
|---|---|---|---|
| Who made it | `owner` (`user-created`, no relation) | `user_created`, `user_updated` | `user_created`, `user_updated`, plus `submitted_by` for the person a portal submission belongs to |
| When | `created_on` | `date_created`, `date_updated` | `date_created`, `date_updated` |
| Primary key | integer | uuid (integer for `businesses`, `industries`) | uuid. Junctions and the singleton use integer |
| Slug | `url` with the `extension-wpslug` interface (template `{{title}}`) | `partners.slug` is plain input, and **every one of the 44 is empty** | `slug` with `extension-wpslug`, unique |
| Status | `published / draft / archived` (`events`: `published / draft / deleted`) | same | `draft / in_review / published / archived` |
| Studio folder | `portal` | `partner_categories` has no folder | `portal` |

`submitted_by` is new rather than reused, for two reasons. `owner` and `user_created` record the account that made the row, and through the portal that is always the `Portal Server` account. Also, `owner` has no relation on these collections.

### New collections (all in the `portal` folder)

**`partners_services`**: the junction between partners and services (`partner_categories`). It replaces `service_one` to `service_four`.

| Field | Type | Notes |
|---|---|---|
| `id` | integer PK | |
| `unique_key` | string, unique, required | `"<partner id>:<category id>"`. Written by the back-fill and the portal server |
| `partners_id` | integer → `partners`, required, on delete CASCADE | No alias on `partners` (see §7, risk 1) |
| `partner_categories_id` | uuid → `partner_categories`, required, on delete CASCADE | No alias on `partner_categories` |
| `sort` | integer | 1 to 4 from the old field order |
| `date_created` | timestamp | |

Both relations carry `junction_field` pointing at each other, so the Studio treats the collection as a junction. To list the partners that offer a service, the portal queries `partners_services?filter[partner_categories_id][_eq]=…&fields=partners_id.*`.

**`partner_members`**: the link between a login and a partner organization.

| Field | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `unique_key` | string, unique, required | `"<user id>:<partner id>"` |
| `user` | uuid → `directus_users`, required, CASCADE | No alias on `directus_users` |
| `partner` | integer → `partners`, required, CASCADE | No alias on `partners` |
| `role` | `owner`, `editor` (default `editor`) | `owner` is reserved for "may manage the partner's other people" later. In v1 staff do that |
| `status` | `active`, `pending`, `removed` (default `pending`) | Only `active` rows grant anything. `pending` means invited and not accepted yet. People are unlinked by setting `removed`, never by deleting |
| `invited_by` | uuid → `directus_users` | |
| `date_created`, `date_updated` | timestamp | |

**`journeys`**: the home page questions. Staff edit them.

`id` uuid · `status` (published, draft, archived) · `sort` · `question` (required) · `description` · `icon` · `search_phrases` (tags) · `destination` (required: a site path or a URL) · `next_step_label` · `next_step_url` · `user_created`, `date_created`, `user_updated`, `date_updated`.

**`podcast_shows`**

`id` uuid · `status` (review set) · `sort` · `title` (required) · `slug` (wpslug, unique) · `description` · `cover` (file) · `partner` (→ partners) · `submitted_by` (→ users) · the four stamps · `episodes` (o2m alias to `podcast_episodes.show`. This alias is safe because both collections are new and every policy that reads shows can also read episodes).

**`podcast_episodes`**

`id` uuid · `status` (review set) · `sort` · `show` (→ podcast_shows, SET NULL) · `title` (required) · `slug` (wpslug, unique) · `summary` · `audio` (file: MP3 upload) · `embed_url` (YouTube or Spotify, used when there is no MP3) · `duration_seconds` · `published_on` (date) · `image` (file) · `transcript` (rich text) · `search_phrases` · `partner` (→ partners) · `submitted_by` · the four stamps.

Rebuilding So-Tier episodes stay on the ST8 website's instance (plan §7, decision 2). These collections hold podcasts uploaded on this instance.

**`promotions`**: featured spots on Discover.

`id` uuid · `status` (review set) · `sort` · `partner` · `kind` (chamber, small_business, media_partner, other) · `title` (required) · `blurb` · `image` (file) · `link_url` · `link_label` · `placement` (discover_featured, discover_spotlight) · `starts_on`, `ends_on` (date) · `submitted_by` · the four stamps.

**`search_misses`**: written by the portal server.

`id` uuid · `unique_key` (the normalised query: lower case, single spaces; unique) · `query` (≤200, required) · `count` (default 1) · `first_seen`, `last_seen` · `resolved` (boolean) · `staff_note` · `date_created`.

**`portal_reviews`**: the review trail, written by the portal server.

`id` uuid · `target_collection`, `target_item` (required, indexed) · `action` (submitted, approved, returned, unpublished, archived) · `note` (the text sent back to the submitter on a return) · `by` (→ users) · `date_created`.

This is a separate collection, not new fields on the content, because Public reads `news`, `partners` and `development_opportunities` with `fields=*`. A review note stored on those rows would be public. It also does not reuse ST8's `moderation_log`, because Insider's `schema.mjs` keeps that collection's `action` choices equal to its own list.

**`portal_globals`** (singleton)

`id` · `ask_ai_enabled` (boolean, default false) · `review_notify_emails` (tags: extra addresses for the review email) · `user_updated`, `date_updated`.

### New fields on existing collections

All of these are nullable with no default value. None is an alias field.

| Collection | Field | Type | Why |
|---|---|---|---|
| `partner_categories` | `description` | text | Partner finder |
| | `icon` | string (select-icon) | |
| | `need` | string | The visitor-voice line, e.g. "I need help finding a site for my business" |
| | `search_phrases` | json (tags) | Question-based search |
| `partners` | `search_phrases` | json (tags) | |
| `news` | `partner` | integer → `partners` (SET NULL) | **Added to the plan.** Without it a partner's people can't manage the partner's stories |
| `news`, `events`, `businesses`, `development_opportunities` | `submitted_by` | uuid → `directus_users` (SET NULL), indexed, read-only in the Studio | A member's own submissions. `development_opportunities` is **added to the plan** |

The existing `partners.service_one` to `service_four`, `partners.category`, `owner` and `created_on` fields are untouched.

### One metadata change on existing fields

`in_review` is added to the `status` dropdown of `events`, `news`, `businesses` and `development_opportunities`, right after `draft`. The column is a plain string, so nothing is retyped and no existing value or choice changes.

| Collection | Choices before | Choices after |
|---|---|---|
| `events` | published, draft, deleted | published, draft, **in_review**, deleted |
| `news`, `businesses`, `development_opportunities` | published, draft, archived | published, draft, **in_review**, archived |

`partners` does not get `in_review`; see decision D2.

### Relations added

`partners_services.partners_id` → partners · `partners_services.partner_categories_id` → partner_categories · `partner_members.user` → directus_users · `partner_members.partner` → partners · `partner_members.invited_by` → directus_users · `podcast_episodes.show` → podcast_shows (alias `episodes`) · `podcast_*.partner` and `promotions.partner` → partners · `news.partner` → partners · `*.submitted_by` → directus_users · the stamp and file fields on the new collections. Every relation into an existing collection has `one_field: null`, which means no alias on that side.

## 3. Review statuses

**Decided:** `draft → in_review → published → archived`, with existing collections keeping their own list plus `in_review`.

| Status | Meaning | Who sets it |
|---|---|---|
| `draft` | Being written, or returned by staff with a note in `portal_reviews` | Submitter (through the server); moderator on a return or unpublish |
| `in_review` | Submitted and waiting in the queue. The review email fires on this | Submitter (through the server) |
| `published` | Live on the site | **Only a moderator's own token, or a Studio administrator** |
| `archived` (`events`: `deleted`) | Withdrawn by the submitter, or retired | Submitter (through the server), moderator |

There is no separate `returned` status: a return is `draft` plus a `portal_reviews` row with `action: returned` and the note. The public site and Insider read `status = published` only, so `in_review` rows are invisible to them. A Studio label of "In review" is used instead of a `$t:` translation key, because Directus has no built-in key for it.

## 4. Access

### How it works

Access follows the `st8-auth` contract: `memberships` (user, app, role, status) → `app_role_policies` → user-level `directus_access` rows, reconciled by the layer's `syncAccess`. The portal adds five policies. None of them has admin or Studio (`app_access`) access.

| Membership (app `portal`) | Policies granted |
|---|---|
| `member` | Portal Member |
| `contributor` | Portal Member + Portal Contributor |
| `moderator` | Portal Member + Portal Moderator |
| `admin` | Portal Member + Portal Moderator + Portal Admin |

`Portal Admin` has one permission: update `partners`, field `status` only, validated to `published`, `draft` or `archived`. Admins publish, unpublish and archive organizations from `/manage` (People → Organizations, and the organization page); the route (`POST /api/manage/partners/<id>/status`) checks the `admin` role and then writes with the admin's own token, so Directus enforces it too and the server account still can't change a partner's status. Each change is logged in `portal_reviews` (`approved`, `unpublished` or `archived` on `partners`) and shows in Activity.

`Portal Server` is attached directly to the `Portal Server` service user. That user has no role, the same as Insider Server and Summit Server.

### What members' own tokens need, and what the server account does

The plan routes every portal write through server routes that check ownership first. The browser never talks to Directus. Two facts shape the design:

1. **A member's access token can reach the browser.** The layer's `GET /api/websocket/token` hands the short-lived access token to the page, for Directus realtime. Anything that token can write, a member can write directly, skipping the server's input cleaning (HTML in rich-text fields), its rate limits and its review rules.
2. **The server account is one shared identity.** In its permissions, `$CURRENT_USER` is the server itself, not the member. Per-member row rules therefore can't be enforced on it; the server route enforces them.

So the split is:

| | Member and contributor tokens | `Portal Server` | Moderator token |
|---|---|---|---|
| Read | Own submissions. Contributors also read their partners' rows and content. All of these are row-filtered by Directus, so `/manage` lists can be read with `getUserDirectus(token)` and Directus enforces the ownership | Everything the portal shows | Every submission |
| Create / edit | **Nothing.** Members' tokens need no write permission | Creates and edits submissions after the route's ownership check. **It can never publish** | Status only: approve, return, unpublish. Admins also: partner status |
| Grant access | n/a | Only the four portal policies | n/a |

What the plan's row-level rules become in practice:

- **"A member can read and edit only their own submissions."** Reading is a Directus rule on their token: `submitted_by = $CURRENT_USER`. Editing is the server route's check (`submitted_by` equals the session user), followed by a write as `Portal Server`.
- **"A member can never set a published status."** This is enforced at two levels. The member's token has no write at all. The server account's permissions reject `published` on create and on update, and every update must carry a status. Editing a live item therefore always takes it back to `in_review` or `draft`, and a leaked server token cannot publish anything.
- **"A contributor can also edit the partner rows and content tied to their partner."** Reading is a Directus rule: an active `partner_members` row for the item's partner, followed with `$FOLLOW(partner_members, partner)` (checked to work on this instance). Writing goes through the server route's check, then `Portal Server`. Partner profile edits are limited to the profile fields listed below.
- **"The server account can only grant the portal's own policies."** `directus_access` create is validated as `policy _in [Portal Member, Portal Contributor, Portal Moderator, Portal Admin]` and `user _nnull`. Delete is filtered the same way. It can't touch role-level rows or any other app's policies.

Two things for session 4 to know:

- Every server `PATCH` of a reviewable item must include `status` (`draft`, `in_review`, or `archived`; for events, `deleted`). Directus refuses it otherwise.
- Approve, return and unpublish should use the moderator's own client (`getUserDirectus`). The server then writes the `portal_reviews` row.

### Permission matrix

Abbreviations: R = read, C = create, U = update, D = delete. "own" means `submitted_by = $CURRENT_USER`. "partner" means the row's partner has an active `partner_members` row for the current user. Fields are `*` unless listed.

| Collection | Portal Member | Portal Contributor (adds) | Portal Moderator | Portal Server |
|---|---|---|---|---|
| `events` | R own | R partner (`partner`) | R all; U `status` ∈ published, draft, in_review, deleted | R; C (status ∈ draft, in_review; `submitted_by` required); U (status required, ∈ draft, in_review, deleted) |
| `news` | R own | R partner (`partner`) | R all; U `status` ∈ published, draft, in_review, archived | R; C and U as above, with archived |
| `businesses` | R own | — | R all; U `status` | R; C; U (as above) |
| `development_opportunities` | R own | R partner (through the `partners` m2m) | R all; U `status` | R; C; U (as above) |
| `development_opportunities_{partners,files,counties}` | R where the parent is own | R where the parent is partner | R all | CRUD |
| `podcast_shows`, `podcast_episodes`, `promotions` | R own | R partner (`partner`) | R all; U `status` | R; C; U (as above) |
| `partners` | — (Public already reads published partners) | R partner | R all (Portal Admin: U `status` ∈ published, draft, archived) | R; U `partner, description, email, phone, website, address, address_two, city, state, zip, location, logo, search_phrases` (not status, slug, sort, owner, category, or the service fields) |
| `partner_categories` | — | — | — | R |
| `partners_services` | — | R partner | R all | C, R, D |
| `partner_members` | R own (`id, partner, role, status`) | R partner (`id, user, partner, role, status`) | R all | C, R, U |
| `portal_reviews` | — | — | R all | C, R |
| `search_misses` | — | — | R all | C, R, U |
| `journeys`, `portal_globals` | — | — | — | R (staff edit them in the Studio) |
| `memberships` | — (ST8 Member Base reads own) | — | — | R all; C with validation `app = portal` and role ∈ member, contributor; U where `app = portal` on `status, role, suspended_until, suspended_reason`, with role ∈ member, contributor |
| `profiles` | — | — | — | C, R, U |
| `profiles_counties` | — | — | — | CRUD |
| `password_reset_tokens` | — | — | — | C, R, U |
| `app_role_policies`, `industries`, `counties` | — | — | — | R |
| `directus_users` | — (ST8 Member Base reads and updates own) | — | — | R `id, email, first_name, last_name, avatar, title, location, status, role, provider, last_access`; C `email, password, first_name, last_name, title, avatar` with presets role = ST8 Member, status = active; U `first_name, last_name, title, avatar, password`, never on an admin (by role or user-level admin policy) or a role-less account |
| `directus_access` | — | — | — | R `id, role, user, policy`; C `user, policy` validated to the 4 grantable portal policies and user-level rows only; D with the same filter |
| `directus_files` | — | — | — | C, R; U own uploads; D own uploads or files in "Member avatars" (as Summit Server) |
| `directus_folders` | — | — | — | R |
| `directus_roles`, `directus_policies` | — | — | — | R `id, name` |

The `Portal Server` rows above that are not portal content are the `st8-auth` contract, copied from `Summit Server` with two changes. Memberships are limited to app `portal` and the roles `member` and `contributor`; Summit Server allows any role. Summit Server has no `password_reset_tokens` delete, and neither does this.

Why the member and contributor reads on `development_opportunities` include its three junctions: `fields=*` expands that collection's alias fields, and Directus refuses the whole read if the reader can't read each junction (see §7, risk 1).

### Who becomes a moderator

The `Portal Server` account cannot create or promote a membership to `moderator` or `admin`. Staff set those roles in the Studio, and the Flow then runs `syncAccess`. The server can still grant `Portal Moderator` and `Portal Admin` through `directus_access`, because `syncAccess` must be able to. That makes a leaked server token able to give someone moderator rights (or partner status changes), the same exposure Insider has with `Insider Moderator`. See decision D5.

## 5. Flows

**"ST8 · Reconcile access on memberships"** (existing, active, owned by Insider's `memberships-flow.mjs`). Today the chain is `sync_access` (Insider) → `sync_access_summit` (Summit; linked on both resolve and reject). The script adds `sync_access_portal`: a POST of the same event to `<app-url>/api/auth/sync-access` with headers `content-type`, `x-st8-sync-secret` (the portal's secret) and `x-st8-actor`.

- It is created **unreached**: no step points at it, so applying it changes nothing.
- `--link-sync` sets `sync_access_summit.resolve` and `.reject` to the new step. This is Summit's own pattern, and it means the portal's call always runs last and can never delay or block Insider's or Summit's.
- `--unlink-sync` sets them back to null.

Re-running Insider's `memberships-flow.mjs` only patches its own step's options, so it keeps the link.

**"Portal · Email staff when something enters review"** (new, **created inactive**). It triggers on create and update of `events`, `news`, `businesses`, `development_opportunities`, `podcast_shows`, `podcast_episodes` and `promotions`. The steps are:

1. A condition: `$trigger.payload.status == in_review`. An update's payload holds only the fields that changed, so this fires once, when an item enters review.
2. Read active portal moderators and admins from `memberships`.
3. Read `portal_globals.review_notify_emails`.
4. Build the recipient list and subject (exec).
5. A condition: anyone to send to?
6. Send an email through Directus's own mailer, with a link to `<app-url>/manage/review` and to the item in the Studio.

It follows `insider/scripts/directus/reports-flow.mjs`. The email never includes the submission's body. Turn it on with `--activate-review` once `/manage/review` exists, and off again with `--deactivate-review`.

Insider's and Summit's own writes never set `in_review`, so this Flow does not run for them. Each event still starts a run that stops at the first condition, and the Flow log records it.

## 6. What each script changes, and how to roll it back

| Script | Changes on `--apply` | Rollback |
|---|---|---|
| `portal-schema.mjs` | Creates 9 collections (`partners_services`, `partner_members`, `journeys`, `podcast_shows`, `podcast_episodes`, `promotions`, `search_misses`, `portal_reviews`, `portal_globals`) with their fields and relations. Adds 10 nullable fields and 5 relations on existing collections. Adds `in_review` to 4 status dropdowns | Delete the 9 new collections in the Studio (nothing existing depends on them; delete `podcast_episodes` before `podcast_shows`). Delete the new fields on the existing collections: `partner_categories.description/icon/need/search_phrases`, `partners.search_phrases`, `news.partner`, `{events,news,businesses,development_opportunities}.submitted_by`. Deleting a field drops its relation and column; they are empty until the portal writes them, so check first. For the status dropdowns, first move any `in_review` rows to `draft`, then remove the choice in the Studio (field → Interface → Choices) |
| `portal-backfill.mjs` | Adds about 145 `partners_services` rows. With `--slugs`, fills the 44 empty `partners.slug` values | Empty `partners_services` (or drop the collection, as above). Slugs: `PATCH /items/partners` with `{ "query": { "filter": { "id": { "_in": [all 44 partner ids] } } }, "data": { "slug": null } }`, or clear them in the Studio. The old service fields were never touched |
| `portal-access.mjs` | Creates 4 policies and 123 permission rows on them only, 7 `app_role_policies` rows for app `portal`, the `Portal Server` user and its `directus_access` row | Delete the 7 `app_role_policies` rows with `app = portal` first, so no further grants happen. Then delete the `Portal Server` user, which revokes its token. Then delete the 4 policies: Directus removes their permission rows and every `directus_access` row that points at them, so anyone `syncAccess` granted them loses them. Insider's and Summit's rows are not involved |
| `portal-flows.mjs` | Adds one unreached step to the memberships Flow. `--link-sync` changes `sync_access_summit`'s `resolve` and `reject` from null to that step. Creates the review Flow, switched off | `--unlink-sync` (puts `resolve`/`reject` back to null), then delete the `sync_access_portal` step in the Studio. Delete the review Flow, or just `--deactivate-review` |

The backup from step 0 has every original permission, access row, policy and Flow if a by-hand restore is ever needed.

## 7. Risks to Insider and Summit

| # | Risk | Why it is safe, or what the scripts do about it |
|---|---|---|
| 1 | **A new alias field on a shared collection breaks other apps' `fields=*` reads.** Checked in the Directus 12.4.1 source: `convertWildcards` expands `*` to every field in the collection, `parseFields` turns a top-level o2m alias into a nested read, and `processAst` → `validatePathPermissions` throws FORBIDDEN for the whole request if the reader has no read permission on the related collection. Public, the legacy `User` policy and Insider Server all read `partners` with `*` | **No alias is added to any existing collection.** `portal-schema.mjs` refuses to. `partners_services` and `partner_members` are read from the junction side, and contributor rules use `$FOLLOW` instead of an alias. The plan's "partners ↔ partner_categories M2M" is therefore a junction without the Studio M2M widget on `partners` (decision D1) |
| 2 | New fields appear in `fields=*` reads. Public reads `news`, `partners`, `partner_categories` and `development_opportunities` with `*`; Insider Server reads `partners` and `events` with `*` | New fields are plain values (an m2o is returned as a bare id with `*`) and nullable. The extra keys are harmless to Insider's code, which lists its fields. **Public will see `news.submitted_by`, `news.partner`, `development_opportunities.submitted_by`, `partners.search_phrases` and the `partner_categories` additions on published rows.** `submitted_by` is an opaque user id (Public can't read `directus_users`), but see decision D4. `events` and `businesses` are not exposed: Public's `events` read lists its fields, and Public can't read `businesses` |
| 3 | The new `in_review` status shows up somewhere it shouldn't | Insider reads `events` with `status = published` only (`insider/server/utils/events.ts`). Public filters `status = published` on every collection here. Insider's events fingerprint counts all rows, so a submission only refreshes its cache. The dropdown change is metadata on a string column |
| 4 | New FK constraints on `events`, `news`, `businesses` and `development_opportunities` | The columns are new and all null. `ON DELETE SET NULL` means deleting a user never blocks or cascades into content. Adding a nullable column and FK on these table sizes (at most 1,295 rows) is instant |
| 5 | `app_role_policies` rows for `portal` change what Insider's or Summit's `syncAccess` does | `syncAccess` only adds or removes policies that `app_role_policies` maps for **its own** app (`managedBy(map, app)` in st8-auth v0.5.1 `server/utils/app-access.ts`). The portal policies are new and mapped only for `portal`, so Insider and Summit never touch them. **Summit's st8-layers version was not checked** (`summit-v2` has no scripts in this checkout); see §8 |
| 6 | Extending the memberships Flow delays or breaks Insider's or Summit's sync | The portal step is added after Summit's and reached on both its resolve and reject, so it always runs last and can't stop the others. It isn't linked until `--link-sync`. Action Flows run after the response, so a slow portal never slows a membership write |
| 7 | The `Portal Server` token leaks | It can't publish, can't change roles or statuses on `directus_users`, can't touch administrators or role-less accounts, can only grant the four portal policies, and only writes `memberships` rows for `portal`. It can still create ST8 Member users, reset non-admin passwords, read every user's email, and grant `Portal Moderator` (decision D5). That is the same reach Insider Server and Summit Server have today |
| 8 | Legacy partners (`User` role, 79 accounts) | Untouched. Their role, Studio access and `User` policy are unchanged. When one signs in to the portal they also get Portal Member (and Contributor once linked), which only adds reads |
| 9 | The review Flow fires on Insider or Summit activity | It is limited to the 7 portal collections and stops unless the payload sets `in_review`, which only the portal does. It is created inactive |
| 10 | A Studio editor (an admin) sees new fields on familiar forms | `submitted_by` is read-only, and all new fields are optional with notes. Staff forms gain fields and lose nothing |

## 8. What could not be verified

The token in `insider/.env` (`DIRECTUS_TOKEN`) **turned out to be an Administrator token** (the user "API", role Administrator), not a read-only one as the brief said. It was used for GET requests only. It could read everything, including `directus_permissions`, so the permission snapshot above is complete. Consider rotating it or replacing it with a read-only token, since it sits in a working copy's `.env`.

Things only an `--apply` on a copy, or a probe with real member accounts, would show:

1. **`$FOLLOW` inside permission rules.** It works in query filters on this instance (checked with a GET), and the 12.4.1 source resolves it in the shared filter code that permission cases use. Using it in a policy's item filter has not been exercised. After step 3, run a probe like Insider's `member-probe.mjs` with a test contributor: it should see its partner's draft events and not another partner's.
2. **`_submitted` in a permission validation.** It is present in 12.4.1's `generate-joi` (it marks the field required). Not yet exercised on an update.
3. **Summit's `syncAccess`.** Summit's layer version and its `Summit Server` script weren't available locally. If Summit runs an st8-auth older than the `managedBy` filter, its `syncAccess` could try to remove portal policies; the `Summit Server` policy would refuse (it can only delete `Summit Member` rows), and the layer logs and skips refused rows. Check Summit's `@hue-studios/st8-layers` tag before step 3.
4. **Directus mail on the review Flow.** Insider's reports Flow already sends through it, so it is expected to work. Not sent here.
5. **The `extension-wpslug` interface on the new `slug` fields.** It is installed (used by `events.url` and `news.url`); its behaviour on uuid-keyed collections wasn't checked.
6. **Insider's `insider/docs/go-live-plan.md` §2 expected `Portal Contributor` to be the renamed legacy `User` policy with Studio access.** This design makes it a new, Studio-less policy, as the portal plan §4 describes. Moving the 79 legacy partners is still open (decision D6).

## 9. Changes to the plan

| Plan said | Done instead | Why |
|---|---|---|
| "`partners_services` many-to-many (partners to `partner_categories`)" | A junction with relations but no `services` alias on `partners` and no alias on `partner_categories` | §7, risk 1: an alias would break `partners?fields=*` for Public, `User` and Insider Server |
| "use existing `slug` for detail pages" | `portal-backfill.mjs --slugs` fills them, because all 44 are empty | No detail page can work without it |
| "`submitted_by` on events, news, podcasts, promotions and businesses" | Also on `development_opportunities` and `podcast_shows` | §4 says partners manage "opportunities", and members submit shows |
| Partners manage "its … stories" | `news.partner` added | `news` had no link to a partner |
| "Contributors can only create and edit rows tied to their own partner, and cannot set `status` to published" | Contributor and member tokens get no writes at all. Writes are `Portal Server`'s, after the route's check, and **that account can't publish either**. Publishing is the moderator's token only | The access token reaches the browser (§4); a server that can't publish limits a leak |
| "A review flow: email staff when a partner submits something" | Fires when anything (member or partner) enters `in_review`. Recipients are portal moderators and admins plus `portal_globals.review_notify_emails` | One queue for all submissions |
| — | `portal_reviews` collection added | The return note needs a home that Public can't read |
| — | `memberships` writes by `Portal Server` limited to `member` and `contributor` | Staff roles are set in the Studio |

## 10. Decisions before `--apply`

- **D0. Go-ahead to apply** on the shared instance, and who runs it with which admin token. Recommended: run step 0 (backup) and steps 1 to 3 in one sitting, outside working hours. Each step takes seconds and none needs downtime.
- **D1. Services in the Studio.** Recommended: keep the junction without an alias for now, and manage services in `/manage` and in the `partners_services` collection. Alternative: add a `partners.services` M2M alias, which needs read on `partners_services` added to Public, `User` and Insider Server first. That is a change to Insider's and the legacy policies, so it would be a separate, signed-off step.
- **D2. Partner profile edits.** As written, a contributor's profile edit (name, description, contact, logo, phrases) goes **live immediately**, because the partner row stays published; services likewise. Status, slug and category stay staff-only. The alternative is to review profile edits too. That needs a draft copy (Directus content versions, or a `partner_edits` collection) and isn't built. Recommended: live edits, with a `portal_reviews` row written for each one so staff can see the changes.
- **D3. Partner slugs.** Approve the 44 generated slugs listed in `docs/directus/dry-run/portal-backfill.txt`, e.g. `the-agency-bc-ida-ldc`, `union-town-of-economic-development-office`, or edit them afterwards in the Studio.
- **D4. Public sees `submitted_by` on published `news` and `development_opportunities`.** It is an opaque id, not a name or email. Recommended: accept for now. To hide it, Public's `news` and `development_opportunities` reads would need explicit field lists. The live portal reads through Public today, so that is a change to the live site's policy, to make at cutover.
- **D5. Can the server grant `Portal Moderator`?** As written, yes, like Insider. The alternative keeps moderator access off the mapping and attached by hand. Then a leaked server token can't create moderators, but suspending a moderator's membership wouldn't remove it. Recommended: as written.
- **D6. The 79 legacy partner accounts.** Out of scope here. They keep the `User` role and its Studio access. Linking them to partners (`partner_members`) and giving them `portal/contributor` memberships is a later data step for session 4 or cutover.
- **D7. Open sign-up** (plan §7, decision 3). The permissions work either way: an unapproved account can only read its own submissions.

## 11. Dry-run results

Run on 2026-12-02 against `https://manage.so-tier.com` (Directus 12.4.1), GET requests only. The full output is in `docs/directus/dry-run/`.

| Script | Result | Requests | Writes |
|---|---|---|---|
| `portal-schema.mjs` | 143 to add (9 collections; 93 fields and 26 relations on the new collections; 10 fields and 5 relations on existing ones), 4 to change (`in_review` choices), 0 already in place | 10 GET | 0 |
| `portal-backfill.mjs --slugs` | 1 batch to add (145 `partners_services` rows for 44 partners; 0 duplicates, 0 broken links), 44 slugs to fill | 3 GET | 0 |
| `portal-access.mjs` | 136 to add: 4 policies, 123 permissions (11 + 12 + 22 + 78) (Member, Contributor, Moderator, Server), 7 `app_role_policies` rows, the service user and its access row | 11 GET | 0 |
| `portal-flows.mjs --link-sync` | 8 to add (the unreached portal step; the review Flow and its 6 steps), 2 to change (link the portal step after Summit's; set the review Flow's first step) | 3 GET | 0 |

Live facts the dry-run relied on: 44 partners (all published, none with a slug), 14 published service categories, 145 service links in `service_one` to `service_four`, 349 events, 25 news, 1,295 businesses and 30 development opportunities. `memberships` has 1 portal row (a moderator). There are no `app_role_policies` rows for `portal`, and no existing collection has a name the portal uses.
