# Accounts and /manage

How people sign in to so-tier.com, what each role can do, how partner staff are linked to their organization, and how
submissions are reviewed. Session 4 of `docs/upgrade-plan.md`; the Directus side (collections, policies, Flows) is in
`docs/directus/portal-schema.md`.

## 1. Sign-in

Accounts are the shared Southern Tier 8 accounts in Directus (manage.so-tier.com), the same ones Industry Insider and
Summit use. The portal uses the `st8-auth` layer from `@hue-studios/st8-layers` (v0.5.1), configured in `nuxt.config.ts`:

| Setting | Value |
|---|---|
| `st8Auth.app` | `portal` |
| `public.st8Auth.defaultAccess` | `public`: anyone can register or sign in; their first sign-in creates a `portal` membership with role `member` |
| `public.st8Auth.protectedRoutes` | `['/manage/']`: signed-out visitors are sent to `/login?redirect=…` |
| `public.st8Auth.appName`, `brandColor` | `SO-TIER`, `#011529` (emails, auth pages) |

The layer brings `/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password` and `/auth/accept-invite`,
all in the `auth` layout, and its server routes under `/api/auth/*`. Sessions are sealed cookies (nuxt-auth-utils,
`NUXT_SESSION_PASSWORD`); the Directus tokens stay on the server.

Public pages are cached and rendered signed-out. The account menu in the header (`app/components/account/AccountMenu.vue`)
is client-only and shows behind `features.accounts`. It and the phone More sheet's "Manage" row (signed in) are the ways
into `/manage`; the site's header and toolbar stay the same there, and Manage's own entries are in `ManageNav` on the page.

## 2. Roles

A person's role in the portal is their `memberships` row for app `portal`. The layer's `syncAccess` maps it to Directus
policies (`app_role_policies`), and the memberships Flow calls `POST /api/auth/sync-access` when staff change a row.

| Role | Who | In /manage | Directus policy |
|---|---|---|---|
| `member` | Everyone who signs in | Their profile; submit events, business listings, podcast episodes and featured spots; see their own submissions and return notes | Portal Member: reads their own submissions, no writes |
| `contributor` | Partner staff (an active `partner_members` row) | Also their organization: profile, logo, services, and its events, stories, podcasts, opportunities and featured spots | Portal Contributor: meant to also read their partners' rows through `$FOLLOW(partner_members, partner)`; in practice Directus denies colleagues' items (see Reads) |
| `moderator` | SO-TIER staff | Also the review queue and the People screen | Portal Moderator: reads every submission, sets `status` only |
| `admin` | SO-TIER staff | Same as moderator, plus **Activity** (`/manage/activity`): every submission, review, withdrawal, live profile edit, partner link and partner status change, newest first, filterable by action, kind and person, with 30-day counts; and **publish, unpublish or archive any organization** | Same as moderator, plus **Portal Admin**: sets a partner's `status` (published, draft, archived) and nothing else. Used by the **Status** menu on People → Organizations and on the organization page. Activity is read by the Portal Server account |

Moderator and admin are set by staff in the Studio (`memberships`). The portal only ever moves people between `member` and
`contributor`. To make someone an admin, open their `memberships` row for app `portal` in the Studio and set `role` to
`admin`; the memberships Flow syncs their access, and the workspace shows Activity the next time they open it.

Activity can't say who removed a partner link (`partner_members` doesn't record it), and it starts from whatever the
review trail holds: anything done in the Studio directly, outside /manage, isn't in it.

**Where writes happen.** Member and contributor tokens can't write anything. Every create and edit goes through a
`server/api/manage/*` route, which checks ownership (`shared/utils/manage.ts`) and then writes as the Portal Server
account. That account can't publish: each update must carry a `status`, and `published` isn't one it may set. Only a
moderator's own token publishes.

**Ownership.** A person may edit an item they submitted (`submitted_by`), and, as a contributor, any item of a partner
they're linked to, whoever submitted it. Business listings are personal. Stories and opportunities always belong to a
partner. Someone else's item answers 404.

**Reads.** A person's own list ("My submissions") is read with their own token, so Directus's `submitted_by` rule
applies too. A partner's items, and any single item opened for editing, are read by the Portal Server account, and only
after the app's check: the person's portal membership is active and has the contributor (or a staff) role, and they have
an active `partner_members` row for that partner, both read by the server (`buildActor`, `partnerItemsFilter`,
`canEditRow` in `shared/utils/manage.ts`). The Directus contributor rule (`$FOLLOW`) doesn't let a contributor's own
token read items a colleague submitted (Directus answers 403), so the app doesn't rely on it.

**Submitter rule:** the Portal Server's create validation has `submitted_by: { _submitted: true }` as well as `_nnull`
(fixed 2026-12-03), so a create without `submitted_by` is refused (400).

## 3. Submissions and review

Statuses: `draft` → `in_review` → `published`. Retired items are `deleted` (events) or `archived` (everything else).

| Who | Can move |
|---|---|
| Submitter | create as draft or in review; draft ↔ in review; withdraw (retire); reopen a retired item as a draft. Editing a live item takes it back to review (or draft) |
| Moderator | approve (in review → published), return with a note (in review → draft), unpublish (published → draft) |

**Batch approval.** In the queue, staff can select up to 50 items (all within the current kind and organization
filter, or one by one) and approve them together after a confirmation (`POST /api/manage/review/batch`, approve only;
a return needs its own note, so it stays one item at a time). The route applies each item through the same single-item
review code, with the moderator's own token: each one is checked for still being in review, gets its own
`portal_reviews` row and counts once against the review rate limit. It answers per item; items that failed (already
changed, gone, refused by Directus) stay selected with the reason. If the session ends or the review limit runs out
mid-batch, the remaining items are not tried and say so.

Every step is logged in `portal_reviews` (read through the server; members can't read it directly). A return note shows
on the submitter's list and edit page until they send it again. The review Flow (step 4c below) emails moderators when
something is sent for review.

Uploads (`POST /api/manage/media`): images are re-encoded to WebP (≤2000px, metadata including GPS removed), up to 8 MB
in; audio must be an MP3, up to 4 MB (Vercel's request body limit; longer episodes use a YouTube or Spotify link).
Files go to the Directus folder for their use (Events, News, Logos, Development Opportunities, Podcasts, Featured) or
the root if that folder doesn't exist. Directus files are publicly readable, including uploads on drafts. A form can
attach only a file its user uploaded (a signed ticket, 24 hours).

Rich text is cleaned on the server (`server/utils/manageHtml.ts`): paragraphs, line breaks, bold, italics, lists and
links only.

Rate limits (per person, per hour, through the layer's shared store): create 20, edit 120, upload 40, review 300,
people 60, join 20.

## 4. Linking partner staff

On **/manage/people** (moderators and admins):

- **Someone with an account:** enter their email, choose the partner and owner or editor, Link. The portal creates or
  re-activates the `partner_members` row and raises their portal membership to `contributor` (never lowers a staff role).
- **Someone without an account:** the same form sends them a join link by email (14 days), and shows the link so you
  can send it yourself. They register or sign in **with that email**, open the link, and are linked then. Nothing is
  written before they accept.
- **Unlink:** sets the row to `removed` (never deleted). If they have no other active link, `contributor` goes back to
  `member`.

Studio alternative: invite them from the Studio (they accept at `/auth/accept-invite`), then link them on /manage/people.

## 5. Vercel environment

Server only unless the name starts with `NUXT_PUBLIC_`. Names and notes are also in `.env.example`.

| Variable | Required | Notes |
|---|---|---|
| `DIRECTUS_SERVER_TOKEN` | yes | Portal Server token (from step 3 of the Directus run order). Sign-in, /manage writes, search |
| `NUXT_SESSION_PASSWORD` | yes | 32+ random characters (`openssl rand -base64 32`). Changing it signs everyone out and voids join links |
| `APP_URL` / `NUXT_PUBLIC_APP_URL` | yes | `https://so-tier.com`, for links in emails |
| `ST8_ACCESS_SYNC_SECRET` | yes | Same value as `PORTAL_ACCESS_SYNC_SECRET` in step 4a |
| `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `SENDGRID_FROM_NAME`, `SENDGRID_REPLY_TO` | yes | Without a key, emails (reset, welcome, partner invites) are a logged no-op |
| `SENDGRID_BCC` | no | Comma-separated silent copies of welcome and partner-invite emails; password resets are never copied (st8-layers v0.5.2) |
| `DIRECTUS_AVATAR_FOLDER` | yes | Id of the "Member avatars" folder |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | yes | Upstash ("st8" database, Vercel Marketplace), shared rate limits. On automatically on Vercel |
| `NUXT_MANAGE_FOLDERS_*` | no | Folder ids for uploads, when the names in §3 don't fit |
| `NUXT_PUBLIC_FEATURES_ACCOUNTS` | no | `false` hides the account menu (it's on by default) |
| `NUXT_INTEGRATIONS_KEY` | for connections with a key | 32 random bytes (`openssl rand -base64 32`). Encrypts stored API keys (§9). Without it ChamberMaster connections can't be saved; calendar feeds still work. Losing it means every key is entered again |
| `INTEGRATIONS_SYNC_SECRET`, `CRON_SECRET` | for the scheduled sync | One random value under both names (§9). Without it `/api/integrations/sync` is a 404 and nothing syncs on its own |

Never deploy `DIRECTUS_TOKEN` or the admin token.

## 6. Go-live checklist

1. Directus steps 1–3 are done (`docs/directus/portal-schema.md` §1) and the env above is in Vercel.
2. **Step 4a:** `DIRECTUS_ADMIN_TOKEN=… PORTAL_ACCESS_SYNC_SECRET=… node scripts/directus/portal-flows.mjs --app-url https://so-tier.com --apply` (dry-run first).
3. Deploy. Check `POST https://so-tier.com/api/auth/sync-access` answers 401 without the secret.
4. **Step 4b:** the same command with `--link-sync`. Change a test membership in the Studio and check the person's policies follow.
5. **Step 4c:** the same command with `--activate-review`. Send a `[TEST]` item for review and check the email arrives.
6. Directus environment: add `https://so-tier.com/auth/accept-invite` to `USER_INVITE_URL_ALLOW_LIST`, so Studio invites can
   link to the portal. (Password resets are the layer's own, through `password_reset_tokens`.)
7. Create the Files folders **Podcasts** and **Featured** (or set `NUXT_MANAGE_FOLDERS_*`); until then those uploads go to
   the root.
8. Give each moderator a `portal` membership with role `moderator` in the Studio.
9. **The 79 legacy partner accounts** (Directus `User` role) keep their role and Studio access. To use /manage for their
   organization each needs a `partner_members` row (user, partner, `owner`, `active`, `unique_key` `<user>:<partner>`)
   and a `portal` membership with role `contributor`. Link them one by one on /manage/people (which does both), or run
   a reviewed data script. Decision D6 in `portal-schema.md` is still open on moving them off the `User` role.
10. Run `node scripts/manage-probe.mjs --test-env <file>` (§7) against production with the test accounts.
11. Clean up `[TEST]` rows made while testing (the probe and test runs list them).

## 7. Checking permissions

`scripts/manage-probe.mjs` signs in as the three test accounts (`INSIDER_TEST_MEMBER`, `PARTNER`, `THIRD` in the file
passed as `--test-env`) and checks: a member reads only their own unpublished items and nothing in `portal_reviews`, and
can't write; a contributor reads no other partner's unpublished items; the Portal Server can't update without a status
(`_submitted`) or create without a submitter. The contributor's `$FOLLOW` read of a colleague's draft is printed as
`KNOWN` (denied by Directus; the app reads those through the server account). It keeps one
`[TEST] manage-probe fixture` draft event for this and never deletes anything. `--try-publish` also checks that the
Portal Server can't publish. The accounts need a portal membership (sign in once); the contributor checks need PARTNER
linked to a partner.

Probe results on 2 December 2026 (run by the coordinator with the owner's approval): 25 of 27 pass. The `$FOLLOW` read
is now reported as `KNOWN`. "Portal Server cannot create without a submitter" still fails: the create went through. Later
runs find that row (`[TEST] manage-probe: must be refused (no submitter)`) and report it instead of creating another.
The one-rule fix, in `portal-access.mjs`, `case 'server'`, the reviewable create rule, is to require the field to be
sent as well as non-null:

```js
P(c, 'create', null, ['*'], { validation: { _and: [{ status: { _in: list.filter((s) => s !== 'deleted' && s !== 'archived') } }, { submitted_by: { _submitted: true } }, { submitted_by: { _nnull: true } }] } }),
```

The script never edits an existing permission row (it reports `!`), so applying this means changing that row in the
Studio or a reviewed one-off step. It's the owner's call.

Unit tests: `tests/manage/` (ownership, partner access, status moves, validators, rich text, upload tickets, join links, profile diff).

## 8. Staff how-to

The step-by-step guides are in Manage itself: **Help** (/manage/help), or "How this page works" on any Manage page.
This section keeps the short version and what is done in the Studio.

- **Review:** /manage/review lists items waiting. Open one, read it (and its history), then Approve, or Return with a
  note saying what to change. "Live" lists published items; "Take off the site" takes one off the site and back to its
  submitter as a draft.
- **Add someone to a partner:** /manage/people → email, partner, owner or editor → Link or invite. If they have no
  account they get an email with a join link; tell them to use that exact address.
- **Remove someone:** /manage/people → Unlink. Their content stays.
- **A partner edits its profile:** the change is live at once (profile fields and services aren't reviewed) and is
  logged in `portal_reviews` with the fields changed.
- **Make someone a moderator:** Studio → `memberships` → their `portal` row → role `moderator`.

## 9. Connections (imported events)

An organization can connect a calendar it already keeps, and its events are imported into the portal for review. The
design is `docs/manage-upgrade-plan.md` §8; the screens are on `/manage/partner/<id>/integrations` (Manage →
Organization → Integrations, or the Integrations button on the organization's page).

**Who.** The organization's `owner` (`partner_members.role`) and portal staff connect, test, sync, pause, resume,
replace a key and remove. An `editor` sees each connection's status and last sync, with no actions, and the page says
why. Anyone else gets 404. Every change is a line in the organization's review trail, so it shows in Activity.

**What can be connected.** ChamberMaster / GrowthZone (association id and API key) and any public calendar feed (an
`https://` `.ics` address: Google Calendar, Outlook, Eventbrite, Localist and most others). The form's fields come from
the server's provider list (`server/utils/integrations/`), so a new provider needs no screen change.

**What is stored, and how.** One row in `partner_integrations` (readable and writable by the Portal Server account
only): provider, label, settings (association id or feed address), status, last sync time, count and error, who
connected it. The API key is encrypted by the portal before it reaches Directus (AES-256-GCM, key in
`NUXT_INTEGRATIONS_KEY`, Vercel only), so the Studio shows ciphertext. A key is typed once: the screen shows only its
last four characters and can replace it, never reveal it. Keys are never logged. A test must pass before a new
connection or a replaced key can be saved.

**The sync.** Every six hours (the Vercel Schedule `integrations-sync` in `vercel.json`, New York time, calling
`/api/integrations/sync` with `CRON_SECRET`), and on "Sync now" (rate limited). Per connection: fetch the feed (https
only, no private addresses, 10 s, 5 MB, at most 500 events), clean it, and match each event on `source_integration` +
`foreign_key`. New events arrive **in review**; an event that changed upstream goes back to review; an upcoming event
that disappeared upstream is withdrawn (`deleted`); past events are left alone. One failing feed never stops the others.
Three failures in a row set the connection to "Needs attention" and stop its scheduled syncs until someone syncs it by
hand or resumes it. At that moment the organization's active owners get one email ("<connection> stopped syncing", the
error in words, a link to the connection; `server/utils/integrations/notify.ts`, through SendGrid like the partner
invite, so no email without `SENDGRID_API_KEY`). They aren't emailed again until it has worked and failed three times
more. With no owner linked, nobody is emailed: it shows only as "Needs attention" on the page.

**Review.** Nothing imported is published without staff: the Portal Server account cannot publish. Imported events
show an "Imported · <provider>" mark in every list, and on `/manage/review` a **Calendar** chip per connection: pick one,
Select, Select all, Approve N. The review email (the Flow "Portal · Email staff when something enters review") skips
imported events once the change in `scripts/directus/portal-flows.mjs` is applied, so a first import doesn't send one
email per event. Imported events are read-only in /manage (the item page shows their values and "Managed in <provider>.
Edit it there; the next sync brings the change in."; the server answers 409 `reason: 'imported'` to any change).

**Pausing and removing.** Pause keeps the connection and its events and stops imports. Remove withdraws the
connection's events that aren't live yet (drafts and those waiting for review) and keeps its live events as ordinary
events the organization edits in /manage; nothing changes in the other calendar. The screen states both before, and
the counts after.

**First import (what staff do).** The 254 events an older ChamberMaster import created have a `foreign_key` (the
ChamberMaster event id) and no `source_integration`; all 254 are `published` (counted 2026-12-03; 93 upcoming). When a
connection syncs, each feed event is matched to an event of the **same organization** with the **same `foreign_key`**.
If several match, the connection's own row wins, then one that isn't deleted, then the oldest. A matched old row is
never duplicated and never withdrawn, and:
- a draft or in-review one is adopted at once: linked to the connection, given the feed's fields, status kept;
- a live (or deleted) one is left exactly as it is while its title, date and time match the feed. The Portal Server
  account may not write a published event without taking it back to review, so linking it would take it off the site.
  The first time it changes upstream it is linked, updated and sent to review like any edit of a live item.
So on the first sync expect: new events (not in the old import) waiting for review, plus later, one by one, old events
that changed. Approve each chamber's first batch from its Calendar chip. Until an old event is linked it shows as an
ordinary event in /manage (editable, no Imported mark), and removing the connection doesn't touch it.

