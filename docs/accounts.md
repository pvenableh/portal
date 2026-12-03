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

- **Review:** /manage/review lists items waiting. Open one, read it (and its history), then Approve, or Return with a
  note saying what to change. "Live" lists published items; Unpublish takes one off the site and back to its submitter
  as a draft.
- **Add someone to a partner:** /manage/people → email, partner, owner or editor → Link. If they have no account they
  get an email; tell them to use that exact address.
- **Remove someone:** /manage/people → Unlink. Their content stays.
- **A partner edits its profile:** the change is live at once (profile fields and services aren't reviewed) and is
  logged in `portal_reviews` with the fields changed.
- **Make someone a moderator:** Studio → `memberships` → their `portal` row → role `moderator`.
