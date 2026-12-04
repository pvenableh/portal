# /manage guides plan

Status: built, 2026-12-03 (G1 to G5; changes from this plan are listed in §10). This file was the contract for the
sessions in §8; `CLAUDE.md` ("Guides") now says how guides are kept up. `CLAUDE.md`, `docs/accounts.md` and
`docs/manage-upgrade-plan.md` still apply in full.

## 1. What is missing today

A person who signs in for the first time lands on an inbox that is empty, with one line of lead text. Nothing says what
Manage is for, what "in review" means, what they may submit, or that an organization's page edits go live at once
while everything else waits for staff. The only how-to is `docs/accounts.md` §8, five lines for staff, in the repo.
Partner staff ask SO-TIER staff, and staff answer from memory.

## 2. Rationale

1. **Help is a place, not a tour.** No spotlight overlays or step-by-step coach marks: they break when a screen
   changes, get dismissed on first sight, are poor with a screen reader and worse on a phone. A guide is a short page a
   person can open, leave, and find again.
2. **One source, three surfaces.** Each guide is written once and shown in the help section, from the page it is
   about, and from the first-visit welcome. A fix to the words lands everywhere.
3. **Only what this person can do.** Guides are filtered by the same roles as `manageNav()`. A member never reads about
   the review queue; an editor's calendar guide says why they see status only.
4. **The interface's own words.** A guide names buttons and pages exactly as the screen does, and takes navigation
   labels from `MANAGE_NAV`, so a renamed entry can't leave a guide wrong.
5. **Phone first, text first.** Numbered steps, one action each, with the screen's icon beside the label. No
   screenshots in v1: every manage screen needs a signed-in session to capture, and they go stale silently.

## 3. Content model

Guides live in the repo, not Directus: no schema or permission change on the shared instance, they are reviewed like
code, and tests can check them. (Staff-editable guides in Directus are a later option; decision 1.)

`shared/guides/`:

- `types.ts`: `Guide { slug, title, summary, audience, topic, minutes, sections, related }`.
  `audience` is `'everyone' | 'partner' | 'owner' | 'staff' | 'admin'`. `topic` is one of *Start here*, *Submitting*,
  *Your organization*, *Reviewing*, *People and activity*. A section is a heading plus blocks; a block is one of
  `p`, `steps` (ordered, each `{ text, icon?, to? }`), `note` (`info` or `caution`), `facts` (label/value pairs, for
  limits and statuses) and `link` (to a manage page or another guide). Inline emphasis is a small token (`**label**`
  for a control's name) rendered by the component into `<strong>`; no markdown parser, no `v-html`.
- `content/<slug>.ts`: one file per guide, so two sessions never edit the same file.
- `index.ts`: `GUIDES`, `guidesFor(who)`, `guide(slug)`, `guideForPath(path)` (the page-to-guide map, §5) and
  `gettingStarted(who)` (§6). Pure, so Vitest reaches them without Nuxt. A guide with no sections is a stub and is
  hidden everywhere.

## 4. The guides

| Slug | Audience | Covers |
|---|---|---|
| `welcome` | everyone | What Manage is, the four areas, how review works (draft → in review → published), where return notes appear |
| `submit-event` | everyone | The form field by field, save as draft or send, what staff look for |
| `submit-listing` | everyone | Business listings; they are personal, not an organization's |
| `submit-podcast` | everyone | Episode, MP3 limit (4 MB) or a YouTube/Spotify link |
| `featured-spot` | everyone | Asking for a featured spot |
| `photos-and-files` | everyone | What can be uploaded, sizes, what happens to an image, that uploads are public |
| `returned-items` | everyone | Reading a note, fixing and sending again, withdrawing, reopening; editing a live item sends it back to review |
| `your-profile` | everyone | Name and photo |
| `organization-page` | partner | Profile, logo, services; **these go live at once**; owner and editor |
| `organization-content` | partner | Events, stories, opportunities and featured spots for the organization; working on a colleague's item; switching organization |
| `connect-calendar` | owner (editors get the status-only part) | ChamberMaster or an `.ics` feed, Test before Save, what imports and when, read-only imported events, pause and remove, "Needs attention" |
| `review-queue` | staff | Approve, return with a note, approve and next, batch approval, Live and Unpublish |
| `review-imported` | staff | The Calendar chip, a chamber's first batch, old-import events |
| `people` | staff | Link by email, the join link, owner or editor, unlink |
| `organization-status` | admin | Publish, unpublish, archive an organization |
| `activity` | admin | What Activity shows and what it can't |

Every fact comes from `docs/accounts.md` §2-§4, §8, §9 and the form or page it describes. A guide never promises what
the server doesn't do, and never mentions Directus, tokens, policies or the Studio (staff tasks done in the Studio stay
in `docs/accounts.md`).

Voice: second person, present tense, short sentences, sentence case, no "simply" or "just". One guide reads in under
two minutes.

## 5. Surfaces

**Help section.** `/manage/help` (index) and `/manage/help/[slug]`, children of `manage.vue`, `ManagePage` root,
`ManageTitle` at the top. A new `MANAGE_NAV` entry, "Help" (`lucide:life-buoy`, group *You*, after Profile). The index
groups the person's guides by topic in `ios-group` rows (title, summary, minutes) with an `AppInput` filter above that
matches title and summary on the client. A guide page renders its sections with `ManageGuide`, then "Related" rows,
then an `AppNextStep` to the page the guide is about. An unknown slug, a stub, or a guide outside the person's audience
is a 404.

**From the page it is about.** `ManageHelpButton` in the `actions` slot of `ManageTitle` on every manage page: a ghost
`AppButton` with `lucide:circle-help` and the accessible name "How this page works". It opens the guide from
`guideForPath(route.path)` in an `AppSheet` (bottom sheet on a phone, dialog on desktop) rendered by the same
`ManageGuide`, with "Open in Help" at the foot. No guide for the path or the person: no button. The map: `/manage` →
`welcome`; `/manage/new` and `/manage/new/<kind>`, `/manage/items/<kind>/<id>` → that kind's guide; `/manage/partner/<id>`
→ `organization-page`; `…/integrations` → `connect-calendar`; `/manage/review*` → `review-queue`; `/manage/people` →
`people`; `/manage/activity` → `activity`; `/manage/profile` → `your-profile`.

**Empty states.** Where a list is empty (`ManageInbox`, `ManageItemList`, `ManageIntegrations`, the review queue), the
`AppEmpty` gains one link to the matching guide.

## 6. First visit

On `/manage`, above the inbox, a **Getting started** card (`ManageWelcome`, a solid `AppCard`, never glass), shown
until the person closes it or finishes it:

- One sentence on what Manage is and a link to `welcome`.
- A checklist from `gettingStarted(who)`, three to four rows by role. Each row is done or not from data the page
  already has, so it is true on any device:
  - everyone: *Add your name and photo* (`me`), *Send your first submission* (`items.length`);
  - partner: *Check your organization's page* (opened once; see below);
  - owner: *Connect your calendar* (optional, marked so);
  - staff: *Open the review queue*, *Read how review works*.
  A row links to the page and names its guide.
- "Hide this" closes it. Help → *Start here* always has the same content.

State: `closed`, and the rows that have no data behind them ("opened once"), are kept in `localStorage` under one
versioned key per user id (`useGuideProgress()`), read after mount so the server and first client render agree. Per
device only, which is acceptable for a card whose content stays in Help. Nothing is written to Directus (decision 2).

Nothing blocks: no modal on sign-in, nothing a person must click through.

## 7. Rules for every session

- Wrappers only (`AppButton`, `AppSheet`, `AppCard`, `AppInput`, `AppEmpty`, `AppNextStep`); nothing in
  `app/components/ui/` is touched; no bare `<input>`.
- No server route, no Directus read or write, no new dependency, no new env var. The feature is client code over data
  the pages already fetch.
- A manage page needs a signed-in session against production, so nothing is checked there. Visual checks go through
  `/styleguide-frame` (a mock `help` page and a guide page, the help button on the existing mock pages, the welcome
  card on the mock overview) at 375px and 1280px, light and dark. A session never signs in.
- The help button must not change where a /manage page lands or how the column slides (`e2e/frame*.spec.ts` stay
  green).
- Ends with `pnpm typecheck && pnpm lint && pnpm check:ui && pnpm test` passing and a short report: what changed, what
  was not verified.

## 8. Sessions

This session conducts: it starts each nested session with a brief that points at the sections below, reads each
session's diff when it reports (a report is not proof), merges the branches in order once the owner says so, and starts
the next wave. It writes no feature code itself. Nested sessions run on Opus 5.5 or Sonnet 5.5, never Fable; each works
in its own worktree on its own branch.

| # | Session | Model | Sections | Touches | After |
|---|---|---|---|---|---|
| G1 | Guide kit and Help section | Opus 5.5 | §3, §5 (Help section), §7 | `shared/guides/{types,index}.ts`, a stub file per slug in `shared/guides/content/` with `welcome` written in full as the pattern, `manage/ManageGuide.vue`, `pages/manage/help/{index,[slug]}.vue`, the `MANAGE_NAV` entry, `styleguide-frame` mock pages, `tests/guides/`, `tests/navigation.test.ts` | none |
| G2 | Guides for members and partners | Sonnet 5.5 | §4, §7 | only `shared/guides/content/{submit-event,submit-listing,submit-podcast,featured-spot,photos-and-files,returned-items,your-profile,organization-page,organization-content,connect-calendar}.ts` | G1 merged |
| G3 | Guides for staff | Sonnet 5.5 | §4, §7 | only `shared/guides/content/{review-queue,review-imported,people,organization-status,activity}.ts` | G1 merged |
| G4 | Help button, empty states, first visit | Opus 5.5 | §5 (from the page, empty states), §6, §7 | `manage/ManageHelpButton.vue`, `manage/ManageWelcome.vue`, `composables/useGuideProgress.ts`, the `actions` slot in each manage page, `ManageInbox`, `ManageItemList`, `ManageIntegrations`, `pages/manage/index.vue`, `styleguide-frame`, `tests/guides/` | G1 merged |
| G5 | Accuracy review, e2e, docs | Opus 5.5 | all | reads every guide against the form, page and route it describes and fixes what is wrong; `e2e/` (help index, a guide, the sheet and the welcome card on `styleguide-frame`, axe); `CLAUDE.md` (a "Guides" section), `docs/accounts.md` §8 (points at Help) | G2, G3, G4 merged |

G2, G3 and G4 share no files and run at the same time. Tests G1 adds and later sessions must keep: every slug in §4
exists; every `to` in a guide is a real manage route; every `related` slug exists; every `MANAGE_NAV` entry resolves to
a guide; `guidesFor` returns nothing above a person's role; after G2 and G3, no guide is a stub.

Order of work for the conductor: start G1 → check, merge → start G2, G3, G4 together → check each, merge → start G5 →
check, merge → final report with what no session could verify (everything on the real, signed-in pages).

## 9. Decisions

1. **Where guides live.** Recommended: in the repo (this plan). Alternative: a `portal_guides` collection staff edit in
   the Studio, which is a schema and permission change on the shared production instance and loses the tests.
2. **Where "seen" is kept.** Recommended: this device (`localStorage`). Alternative: a field on the person in
   Directus, so the card stays closed on every device; a schema change and the feature's only write.
3. **Screenshots.** Recommended: none in v1. Alternative later: captures of the `/styleguide-frame` mock pages,
   regenerated by a script so they can't go stale.
4. **A printable one-page "Welcome to Manage"** for staff to send with a partner invitation: not in this plan; a
   small follow-up once the guides are written.

## 10. What changed while building

1. **The staff action is "Take off the site"**, not "Unpublish": the review page's button says so, and `review-queue`
   and `docs/accounts.md` §8 follow the screen. (Organizations still have **Unpublish** in their Status menu.)
2. **Getting started's first row is "Add your name"**, not "Add your name and photo": the overview knows the person's
   first name but not whether they have a photo, and a row must not tick for something it can't see.
3. **`submit-event` has no "what staff look for"**: nothing in the code or the docs defines review criteria, so the guide
   says only that staff publish it or send it back with a note.
4. **Control names may contain "just"** (the **Just me** choice in **Submitting for**): the voice test bans the filler
   word in prose, not inside a `**…**` name.
5. **Bold navigation labels come from `nav()` or `navShort()`** (tested), so the phone strip's "Organization" is no
   longer typed out.
6. **Four things the review found in /manage itself were fixed after G5** (2026-12-04), each with its guide:
   withdrawn items are listed again (the newest 20 per kind that a person withdrew in /manage, so **Reopen as a
   draft** stays in reach from the overview and an organization's **Withdrawn** chip); the item page marks a draft
   staff sent back **Returned**, as the lists do; the featured-spot form takes what Discover shows (headline 120,
   short description 280, button text 40, `PROMOTION_LIMITS`); and "Only people not linked" on People is an
   `AppCheckbox`.
7. **Not checked by any session:** the real, signed-in pages. In particular, whether a person's own account may
   read their withdrawn rows in production; if it may not, the withdrawn block stays empty and nothing else changes.
