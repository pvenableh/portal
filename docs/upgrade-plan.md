# SO-TIER portal upgrade plan

Status: draft for approval, 2026-12-02. Nothing has been built or changed in Directus yet.

This file is the shared contract for every build session. Session briefs point here instead of repeating it.

## 1. Where things stand

**The portal today** is a small read-only site: Nuxt 3.11, Nuxt UI v2, Tailwind 3, `nuxt-directus-next`, deployed to Vercel edge. It has 9 pages and about 45 components, almost no TypeScript, and the browser reads Directus directly through the public role. It has no login, no forms, no search, no podcasts and no PWA setup. The seven "I want to..." items on the home page are hard-coded links.

**Directus** is the shared instance at `manage.so-tier.com` (12.4.1), also used by Insider and Summit. The ST8 website is on a *different* instance (`manage.southerntier8.org`), which is where its podcast episodes live.

- 44 partners each pick up to four of 14 services. They are stored as four separate fields (`service_one` to `service_four`) pointing at `partner_categories`, so "which partners offer site selection" cannot be asked in one query.
- The shared `memberships` collection already lists `portal` as an app and `contributor` as a role, but no Portal policies exist and nothing links a user to a partner organization.
- No podcast collection exists on this instance.
- The tokens in `insider/.env` can read the schema but none is an admin token.

**Security item to fix first:** four ChamberMaster API keys are hard-coded in `server/api/events.js` and `server/api/test.js` and remain in git history. Rotate them and move them to env vars.

## 2. Target stack

Match Earnest (the newest of the reference projects), using HOA Connect's cleaner port of the glass system.

| Area | Today | Target | Source to port from |
|---|---|---|---|
| Framework | Nuxt 3.11, root-level dirs | Nuxt 4.7, `app/` + `server/` + `shared/` | Earnest |
| Styling | Tailwind 3 + config file | Tailwind 4, CSS-first (`@theme`) | Earnest `app/assets/css/tailwind.css` |
| Components | Nuxt UI v2 | shadcn-vue on reka-ui, thin `App*` wrappers | Earnest `components/App/` |
| Directus | `nuxt-directus-next`, browser reads direct | `@directus/sdk`, server-only, cached read routes | ST8 `server/utils/directus.ts`, `server/api/cms/` |
| Types | none | generated schema in `shared/directus/` | Insider |
| Auth | none | `nuxt-auth-utils` + `st8-auth` layer from `@hue-studios/st8-layers` | Insider |
| Validation | unused vee-validate/yup | zod, shared by client and server | Insider `shared/utils/` |
| Glass and iOS feel | none | glass tokens, bottom sheet, sliding pill, haptics, safe areas | HOA Connect `core/app/assets/css/earnest-ui.css`, `theme-app.css` |
| Navigation feel | static header | compact header, mobile toolbar, native-style page slide | ST8 `page-slide.client.ts`, `MobileToolbar.vue` |
| Search | none | question-based index + optional AI answer | ST8 `server/utils/searchIndex.ts`, `server/api/ask.post.ts` |
| Tests and lint | ESLint 8 | ESLint 9 flat, Vitest, Playwright smoke | Earnest |
| Deploy | Vercel edge | Vercel (Node) | Earnest |

Versions follow what `@hue-studios/st8-layers` (v0.5.1) requires of its host: Nuxt 4.6 or later, `@directus/sdk` 27, `nuxt-auth-utils` 0.5.31, `@vueuse/core` 15, `sharp`. That means Insider is the reference for the data and auth plumbing, and Earnest and HOA Connect are the reference for the interface. The layer is installed from a git tag, the same way Insider does it.

### Component rule (enforced, same as Insider)

- `app/components/ui/` holds only what the shadcn-vue CLI generates. It is never edited by hand, by a formatter or by a linter, and it is excluded from ESLint and Prettier.
- Add a base component with `pnpm exec shadcn-vue add <name>`. Take upstream changes with `add <name> --overwrite`, review the diff, and commit it on its own.
- Every customization is a wrapper or composition in our own folders: `app/components/app/` for the shell and shared wrappers (`AppButton`, `AppSheet`, `AppDialog`), and a feature folder per area (`partners/`, `search/`, `podcast/`, `manage/`). Glass, brand colors and radii are applied through theme tokens and wrapper classes, never by changing a base component.
- If a base component cannot do the job through props, slots and classes, build a new component beside it. Do not fork it in place.
- Base components are imported from their barrel (`import { Button } from '~/components/ui/button'`) and are not auto-registered.
- `pnpm check:ui` regenerates `app/components/ui/` with the pinned CLI version and fails on any difference. CI runs it. Port `scripts/check-ui.mjs` and the matching `CLAUDE.md` section from Insider in session 0, so every later session inherits the rule.
- The `st8-auth` layer imports `alert`, `button`, `field` and `input` from the host's `ui/` folder, so those four stay stock for that reason too.

Glass rules carried over from Earnest: glass on chrome and floating controls only, content on solid surfaces, no glass on glass, blur capped at 20px, reduced-transparency and reduced-motion fallbacks. Copy Earnest's `.claude/skills/apple-design` and `better-ui` into this repo so every session follows them.

SO-TIER keeps its own brand (colors, fonts, map artwork). Jen asked for the Greater Ops *interface*, not a new look.

## 3. Client feedback mapped to features

**"Is it AI or question-based search?"** Both, in layers, the same way the ST8 site does it. The base is a question-based index built from Directus: every service, partner and page carries plain-language phrases in the visitor's voice ("I need help finding a site for my business"). It works with no AI. On top sits an optional "Ask SO-TIER" answer that writes two or three sentences from the top results only, using Claude Haiku, behind a Directus on/off switch and rate limits. Searches that find nothing are logged so staff can add phrases.

| Feedback item | What gets built |
|---|---|
| 1. Redesign, clearer flow and calls to action | New shell (glass header, mobile toolbar, page slide), every page ends with a "next step" block |
| 2. Key questions guide the content | Home opens with "How can we help you explore the Southern Tier?", a search field and question tiles. The questions are Directus records (`journeys`), each with phrases, a destination and a next step. Starter set: discover the region, relocate, grow my business, promote my business, invest |
| C. New page: Rebuilding So-Tier | Story page with sections for housing and infrastructure, plus a podcast list and player (MP3 upload or YouTube/Spotify embed, transcript) ported from ST8's `PodcastEpisode.vue` |
| D. Partner page by need | "I'm looking for..." picker and search. Choosing "Site selection" or "Incentives and capital" lists every partner offering it. Each partner gets a detail page |
| E. Discover page promotion | "Featured" spots on Discover for chambers, small businesses and media partners, submitted by partners and approved by ST8 staff |
| Partners manage their own content | Partner workspace at `/manage`: edit profile and services, submit events, stories, podcasts, opportunities and featured spots. Everything saves as a draft for staff review |

## 4. Accounts: partners and users

Sign-in comes from the `st8-auth` layer, unchanged. It already lists `portal` as an app, so no release of `st8-layers` is needed for the first version.

**What the layer gives the portal for free:** login, registration, password reset, invite acceptance, the sealed server-side session, the shared profile and avatar, rate limits, suspension, and per-app access through `memberships`. One account works across Insider, Summit and the portal. An Insider member who signs in to the portal is joined to it automatically as a `member`.

**How the portal configures it:** `st8Auth.app = 'portal'`, `defaultAccess: 'public'`, `protectedRoutes: ['/manage/']`. The site stays public; only the workspace needs a session. Cached public pages render signed out, so account UI on them is client-only.

**What the portal has to provide** (the layer's contract with its host):

- `getDirectus()` and `getUserDirectus(token)` server utils, both wrapped in `withDirectusRetry`.
- A `Portal Server` service account and policy, modelled on `Insider Server`, that can only grant the portal's own policies.
- An `auth` layout, the shadcn `alert`, `button`, `field` and `input` components, and the `eyebrow`, `glass` and `border-glass-border` theme utilities.
- The shared Upstash store mounted in a Nitro plugin, and the session, SendGrid and sync-secret env vars.
- The existing memberships Flow extended to call the portal's `/api/auth/sync-access` as well.

**What is new and lives in the portal, not the layer:** who belongs to which organization. The layer knows a person's role in an app but nothing about partner organizations.

| Who | Membership role | Can do in `/manage` |
|---|---|---|
| Any signed-in user | `member` | Edit own profile. Submit an event, a business listing, a podcast or a featured spot for review |
| Partner staff | `contributor` + a `partner_members` row | All of the above, plus edit their organization's profile, services and logo, and manage its events, stories, podcasts and opportunities |
| ST8 staff | `moderator` or `admin` | Review queue: approve, return or unpublish. Invite people and link them to a partner |

How a partner gets in: staff invite the person from the review area (or the Studio), the person accepts through the layer's invite page, and a portal server route sets their membership to `contributor` and creates the `partner_members` row. The 79 legacy partner accounts keep their existing Directus role; the layer never writes it.

All writes go through portal server routes that check ownership first, as Insider does. The browser never talks to Directus.

If Insider or Summit later need the same organization link, `partner_members` and its helpers can move into a new `st8-orgs` layer. Any change to `st8-layers` is a tagged release that every app's checks run against first, so it stays out of scope until needed. `st8-social` (comments and reactions on stories or podcasts) is available later the same way.

## 5. Directus changes

All additive. Existing fields stay until cutover so the live site keeps working. Changes are written as idempotent scripts in `scripts/directus/` and only run with an admin token after sign-off.

- `partners_services` many-to-many (partners to `partner_categories`), back-filled from the four service fields.
- `partner_categories`: add `description`, `icon`, `need` (visitor-voice line), `search_phrases`.
- `partners`: add `search_phrases`; use existing `slug` for detail pages.
- `partner_members`: user, partner, role (owner or editor), status. This is the missing link between a login and an organization.
- `submitted_by` (user) on events, news, podcasts, promotions and businesses, so a member's own submissions can be listed and edited.
- `journeys`: question, phrases, destination, next step, sort, status.
- `podcast_shows` and `podcast_episodes`: title, audio file or embed URL, transcript, partner, status.
- `promotions`: partner, title, image, link, placement, start and end dates, status.
- `search_misses` and a `portal_globals` singleton with `ask_ai_enabled`.
- Policies `Portal Member`, `Portal Contributor`, `Portal Moderator` and `Portal Server`, plus `app_role_policies` rows for app `portal`. Contributors can only create and edit rows tied to their own partner, and cannot set `status` to published.
- A review flow: email staff when a partner submits something.

## 6. Sessions

This session coordinates only: it writes briefs, checks each branch's diff and build, and asks before merging. Build sessions start fresh (no inherited conversation), each in its own worktree and branch, and read this file plus the reference paths named in section 2. No more than three writers at once, and no two sessions own the same files.

| # | Session | Model | Owns | Needs |
|---|---|---|---|---|
| 0 | Foundation: Nuxt 4, Tailwind 4, shadcn, server-only Directus reads, generated types, secrets to env, dead code removed, all 9 pages still render | Sonnet | whole repo | nothing |
| 1 | Directus schema scripts and permission design (section 5), dry-run only | Opus | `scripts/directus/` | nothing, runs alongside 0 |
| 2 | Design system and shell: glass tokens, header, mobile toolbar, page slide, bottom sheet, haptics, manifest | Sonnet | `app/assets/css/`, `app/components/layout/`, `app/layouts/`, `app/plugins/` | 0 |
| 3 | Search and Ask SO-TIER | Sonnet | `server/utils/search*`, `server/api/search/`, `server/api/ask*`, `app/components/search/` | 0, schema applied |
| 4 | Accounts and workspace (section 4): wire `st8-auth`, `Portal Server` account, invite and partner linking, `/manage` for members, partners and staff review | Opus | `app/pages/manage/`, `server/api/manage/`, `app/layouts/auth.vue`, `server/plugins/shared-store.ts` | 0, schema applied |
| 5 | Home question flow, partner finder and partner detail pages | Sonnet | `app/pages/index.vue`, `app/pages/partners/` | 2, 3 |
| 6 | Rebuilding So-Tier page and podcasts | Sonnet | `app/pages/rebuilding-so-tier/`, `app/components/podcast/` | 2 |
| 7 | Discover with featured spots, and reskin of the remaining pages (industries, investments, opportunities, events, stories) | Sonnet | the other `app/pages/` folders | 2 |
| 8 | QA: responsive and accessibility pass, Playwright smoke tests, code review, cutover checklist | Sonnet | `tests/`, fixes anywhere | all |

Order: 0 and 1 together. Then 2, 3 and 4 together. Then 5, 6 and 7 together. Then 8.

Opus is used only where a mistake is expensive: permissions on a Directus shared by three apps, and authentication. Haiku is used at runtime for Ask SO-TIER. Fable is used for coordination only.

All work lands on an `upgrade` integration branch; `main` and the live site are untouched until cutover.

## 7. Decisions needed before starting

1. **Schema changes on the shared Directus.** Session 1 only writes and dry-runs scripts. Applying them needs an admin token and an explicit go-ahead, because Insider and Summit share the instance.
2. **Podcast source.** "Rebuilding So-Tier" episodes already exist on the ST8 website's Directus. Recommended: the portal reads those from the ST8 instance (one place to edit) and stores partner-uploaded podcasts in its own new collections.
3. **Open sign-up.** Decided: sign-in uses `st8-auth`. Still open: whether anyone may register and submit content for review (recommended, it is what lets chambers and small businesses contribute), or accounts are by invitation only.
4. **Publishing.** Recommended: partner submissions go to staff review before they appear.
5. **Discover promotion (item E).** The client's intent is unclear. Recommended first version: free featured spots approved by staff, no payments. Worth confirming with Jen whether she means paid advertising.
6. **Ask SO-TIER.** Needs an Anthropic API key in Vercel. The site works without it.
