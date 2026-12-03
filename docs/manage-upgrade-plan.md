# /manage upgrade plan

Status: draft for approval, 2026-12-03. Nothing here is built. This file is the contract for the sessions in §7; a
session brief points at its section instead of repeating it. `CLAUDE.md` and `docs/accounts.md` still apply in full.

## 1. What is wrong today

| Problem | Where it comes from |
|---|---|
| Opening /manage replaces the site's navigation. The header and the phone toolbar show workspace entries, and the only way back to the site on a phone is inside the More sheet. | `useShellNav()` swaps `header`, `toolbar` and `more` when the path is under `/manage`; `Header.vue` and `MobileToolbar.vue` render whatever it returns. |
| Every manage page opens with a full-width navy hero and a 56px uppercase title. On a phone the first screen is mostly heading. | `ManageHeading.vue` (a `.dark` hero pulled up under the header), used by all 11 pages. |
| Inputs are inconsistent. Text inputs and selects use `rounded-[var(--radius-control)]` (14px) in forms and `rounded-full` in toolbars; each page writes the classes by hand. Selects are bare native `<select>` elements with `px-3`, so the browser draws its own chevron against the right edge, and on the pill-shaped ones it sits almost outside the curve. | 20+ hand-written `class="glass-field h-11 …"` strings across `ManageItemForm`, `ManagePartnerForm`, `people.vue`, `profile.vue`, `partner/[id].vue`, `review/[kind]/[id].vue`. No shared field wrapper exists. |
| The overview is a menu of cards, not a list of what needs doing. Staff see "3 items waiting" as one card among six. | `pages/manage/index.vue`. |
| Chamber event feeds are four hard-coded associations with keys in Vercel env vars. Adding a fifth chamber is a code change and a deploy, and nothing imports the feed into the site's events yet. | `server/utils/chambermaster.ts`. |

## 2. Rationale

Manage is a tool inside the site, not a second site. Three rules follow, and every decision below comes from one of them.

1. **The site's navigation never changes.** A person in Manage is still on so-tier.com and can leave to any section in
   one tap. Manage gets its own, second level of navigation that belongs to the page, not to the shell.
2. **Function before decoration.** A manage page starts with a small title and the thing you came to do. No hero, no
   uppercase display type, no navy band. Brand lives in the shell (header, toolbar) and in the accent colour.
3. **One field, everywhere.** A text input, a select and a search box are the same pill: same height, same padding,
   same focus ring, same chevron position. They come from one set of wrappers, so a page can't get it wrong.

The work is judged on a phone first. Most partner staff will add an event from a phone, and staff will approve from one.

## 3. Navigation

**Shell.** `Header` and `MobileToolbar` always show the site sections. `useShellNav()` loses its workspace branch (or is
removed in favour of `useNav()`), along with the "Manage" chip by the logo and the underline variant of the header
thumb. The entry points to Manage are the account menu (already there) and a "Manage" row in the phone More sheet when
signed in.

**`ManageNav` (new, `app/components/manage/`).** One component, two layouts, fed by `manageNav()`:

- **From `lg`:** a sticky left rail (15rem) inside `ManagePage`, on a solid surface. The organization switcher sits at
  the top (only for people with more than one organization). Entries are grouped with small labels:
  *Work* (Overview, Submit), *Organization* (Page, Content, Integrations), *Staff* (Review, People, Activity), *You*
  (Profile). Review carries a count badge.
- **Below `lg`:** a horizontally scrolling strip of pills under the site header, sticky, 44px targets, the current one
  scrolled into view. It slides away on scroll down and returns on scroll up (the same scroll signal as
  `useCompactHeader`). Solid surface, not glass: it sits next to the glass header, and content chrome stays calm.

`MANAGE_NAV` gains `group` and optional `badge` keys; `manageRank` keeps driving the page-slide direction. Roles are
filtered exactly as today (`staff`, `admin`, and Organization only for linked people). The routes keep their own checks.

**`ManagePage`** becomes the two-column frame (rail + content, `max-w-6xl`), and still clears the floating header.

## 4. Page headers

`ManageHeading` is replaced by **`ManageTitle`**: an optional back link, an `h1` at `text-2xl` (`md:text-3xl`), sentence
case, regular weight, one optional line of muted lead text, and an `actions` slot on the right (below on phones). It sits
on the page background. No `.dark` subtree, so `ManageOrgSwitcher` and `ManagePartnerStatus` drop their white-on-navy
styles. Same props as `ManageHeading` (`title`, `back`, default and `actions` slots; `eyebrow` is dropped), so the swap
in each page is mechanical. Delete `ManageHeading.vue` when the last page moves.

## 5. Fields

New wrappers in `app/components/app/`, each with a usage note at the top. They compose the stock shadcn base
(`ui/input`, `ui/textarea`, `ui/field`); nothing in `ui/` is edited.

| Wrapper | What it is |
|---|---|
| `AppInput` | `ui/input` as a pill: `h-11 rounded-full px-4 text-base`, `glass-field` look. Optional leading icon and trailing slot (clear button, unit). |
| `AppSelect` | A native `<select>` (still the best picker on a phone) with `appearance-none`, `pl-4 pr-10`, and our own `lucide:chevron-down` fixed 16px from the right edge, vertically centred, `pointer-events-none`. Same pill, same height. Optional leading icon. Props: `options`, `placeholder`. |
| `AppTextarea` | `ui/textarea` with `rounded-[1.375rem] px-4 py-3` (the pill's 22px corner, so a one-line textarea and an input match). |
| `AppCheckbox`, `AppSwitch` | 44px hit area, brand accent, label on the right. |
| `AppField` | Label, control slot, hint, error; wires `id`, `aria-describedby`, `aria-invalid`. Replaces the repeated `Field`/`FieldLabel`/`FieldError` blocks. |

Tokens (`tokens.css`): add `--radius-field: 9999px` and `--radius-field-multiline: 1.375rem`; `glass-field` uses
`--radius-field`. `--radius-control` stays for buttons and menus. Set `--st8-auth-radius` to `--radius-field` so the
sign-in pages match.

Then replace every hand-written field: the manage forms and pages listed in §1, `ManageUpload`'s button row,
`FiltersSelect` and `FiltersSearch` on the public pages (they become thin uses of `AppSelect` / `AppInput`). Add a
"Fields" section to `/styleguide` showing every wrapper empty, filled, focused, invalid and disabled, light and dark.
Done means `grep -rn "glass-field" app/pages app/components` finds only the wrappers.

## 6. Doing the work on a phone

**Overview becomes an inbox** (`pages/manage/index.vue`), in this order, each block hidden when empty:

1. *Needs your changes*: returned items with the note's first line.
2. *Waiting for review* (staff): the first five queue items, count in the heading, link to the queue.
3. *In review* and *Drafts*: the person's own.
4. One primary button, "New", opening a sheet (`AppSheet`) with the kinds they may submit. The four kind cards go away.

**Lists** (`ManageItemList`, review queue, partner content): `ios-group` rows with title, kind icon, date, status pill;
filter chips for kind and status above (`FiltersChips`), not a select.

**Review** (`review/index.vue`, `review/[kind]/[id].vue`): the item reads as it will on the site; Approve and Return sit
in the sticky action bar that forms already use; Return opens a sheet for the note. After a decision the next item in
the queue opens ("Approve and next"). The queue supports selecting several items of one source and approving them
together (needed for imported events, §8); the route applies each one through the existing single-item review code so
the trail in `portal_reviews` stays complete.

**Forms**: one column below `sm`, a `max-w-2xl` column above, the sticky bar unchanged. Date and time stay native inputs.

Nothing in this section changes a server rule: ownership, statuses and rate limits are as `docs/accounts.md` describes.

## 7. Sessions

Each session starts fresh, reads `CLAUDE.md`, this file's named sections and only the files listed. It does not
re-explore the repo. It ends with `pnpm typecheck && pnpm lint && pnpm check:ui && pnpm test` passing, a look at
`/styleguide` (and the changed pages where they render signed out) at 375px and 1280px in light and dark, and a short
report: what changed, what was not verified. Manage pages need a signed-in session against production Directus, so
visual checks go through `/styleguide` sections with mock data; a session never signs in or writes to Directus.

| # | Session | Sections | Touches | After |
|---|---|---|---|---|
| M1 | Field kit | §5 | `app/components/app/App{Input,Select,Textarea,Checkbox,Switch,Field}.vue`, `tokens.css`, `glass.css`, `Filters/*`, field markup in the manage forms and pages, `/styleguide` | none |
| M2 | Shell and titles | §3, §4 | `shared/utils/navigation.ts`, `useShellNav.ts`, `Layout/Header.vue`, `Layout/MobileToolbar.vue`, `manage/ManageNav.vue`, `ManagePage.vue`, `ManageTitle.vue`, heading lines in all manage pages, navigation tests | M1 (same page files) |
| M3 | Inbox, lists, review | §6 | `pages/manage/index.vue`, `ManageItemList.vue`, `review/*`, one bulk-review route in `server/api/manage/review/` | M2 |
| M4 | Integrations, server | §8 | `server/utils/integrations/*`, `server/api/manage/partners/[id]/integrations/*`, `server/api/integrations/sync.*`, `scripts/directus/portal-integrations.mjs` (dry run only), `tests/integrations/` | none; can run beside M1 |
| M5 | Integrations, screens | §8 | `pages/manage/partner/[id]/integrations.vue`, `manage/ManageIntegration*.vue`, schedule config, `docs/accounts.md`, `.env.example` | M1, M2, M4 and the Directus apply |

M1 and M4 share no files and can run at the same time. M2 follows M1, M3 follows M2. M5 is last. Each is one commit
series on its own branch, merged in order.

## 8. Integrations (ChamberMaster and others)

Yes: an organization's owner can connect a platform themselves, without a deploy. What makes it safe is where the key
lives and what an import is allowed to do.

**Who.** A partner's `owner` (the `partner_members` role) and portal staff can add, test, pause and remove a connection.
An `editor` sees its status only. Every change is written to the review trail so it shows in Activity.

**Storage.** A new collection, `partner_integrations` (in the `portal` folder): `partner`, `provider`, `label`, `config`
(JSON: association id, feed URL), `secret` (text), `status` (`active`, `paused`, `error`), `auto_publish` (staff only),
`last_sync_at`, `last_sync_count`, `last_error`, `created_by`. Only the Portal Server account can read or write it; no
member, contributor or moderator policy mentions it. The portal encrypts `secret` before writing (AES-256-GCM, key in
`NUXT_INTEGRATIONS_KEY`, Vercel only), so someone with Studio access on the shared instance sees ciphertext. A key is
typed once, never sent back to the browser (the screen shows the last four characters), never logged.

`events` gains `source_integration` (M2O, null for hand-made events). `events.foreign_key` already exists and holds the
other platform's id; the pair is the upsert key.

**Providers.** One adapter per platform in `server/utils/integrations/`, each exporting `fields` (what the form asks
for), `test(config, secret)` and `fetchEvents(config, secret)` returning the same normalised event shape.

| Provider | Asks for | Notes |
|---|---|---|
| ChamberMaster / GrowthZone | Association id, API key | The current `chambermaster.ts` moved behind the adapter. The four env keys become four rows; the env fallback stays until they are entered. |
| Calendar feed (iCal) | A public `.ics` URL | No secret. Covers Google Calendar, Outlook, Eventbrite organizer feeds, Localist, The Events Calendar and most others, so it is the second adapter built. |
| Later | | Eventbrite API, Wild Apricot, an RSS adapter for news. Member directories to business listings is a separate decision: it imports people's data. |

**Sync.** A private route runs on a Vercel Schedule (every six hours) and from a "Sync now" button (rate limited). Per
connection: fetch, normalise, clean the HTML with `manageHtml.ts`, upsert by `source_integration` + `foreign_key`, retire
events that disappeared upstream, record the result on the row. One failing feed never stops the others; three failures
in a row set `status: error` and email the owner.

**Review.** Imported events arrive as `in_review`, like any submission: the Portal Server account cannot publish, and
that stays true. Staff approve a feed's batch in one action (§6). Imported events are read-only in Manage; they are
edited where they came from. Whether a trusted feed may publish without review is decision 2 below.

**Guards.** Feed URLs: `https` only, no private or link-local addresses after DNS resolution, no redirects off-host, 10
second timeout, 5 MB cap. Field lengths capped; at most 500 events per feed per run. Test and sync are rate limited per
person. zod on every route; ownership checked with `buildActor` as the other manage routes do.

**Directus.** The collection, the event field and their permissions are a schema and permission change on the shared
production instance. M4 writes `scripts/directus/portal-integrations.mjs` in the existing dry-run style and stops. It is
applied only after the owner reads the dry-run output and says so.

## 9. Decisions needed before M4 and M5

1. **Schema change.** Approve adding `partner_integrations` and `events.source_integration` to manage.so-tier.com
   (after reading the dry run).
2. **Publishing imports.** Recommended: everything goes through review, with one-tap batch approval. The alternative,
   auto-publish for feeds staff mark as trusted, needs a new narrow Directus permission (publish only events that have
   a `source_integration`) and means a chamber's mistake appears on the site unreviewed.
3. **Who connects.** Recommended: owners and staff. Alternative: editors too.
4. **`NUXT_INTEGRATIONS_KEY`.** A new secret in Vercel. Losing it means every connection is re-entered.

M1 to M3 need none of these.
