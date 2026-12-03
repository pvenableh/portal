# Portal Directus scripts

Idempotent, additive scripts for the portal upgrade on the shared Directus at `manage.so-tier.com` (shared with Insider and Summit). The data model, the permission matrix, the run order, rollbacks and risks are in [`docs/directus/portal-schema.md`](../../docs/directus/portal-schema.md).

Every script is a **dry-run by default**: it sends only GET requests and prints a diff against the live schema (`+` add, `~` change, `!` note; `--verbose` also shows `=` for what is already in place). Writing needs `--apply` **and** an administrator token in `DIRECTUS_ADMIN_TOKEN`. DELETE is refused in every mode. Plain Node 22, no dependencies.

| Order | Script | What it does |
|---|---|---|
| 1 | `portal-schema.mjs` | New collections (`partners_services`, `partner_members`, `journeys`, `podcast_shows`, `podcast_episodes`, `promotions`, `search_misses`, `portal_reviews`, `portal_globals`), new nullable fields on existing ones, and `in_review` in four status dropdowns |
| 2 | `portal-backfill.mjs [--slugs]` | `partners_services` rows from `service_one`…`service_four` (left intact); `--slugs` fills the empty `partners.slug` values |
| 3 | `portal-access.mjs` | Policies `Portal Member`, `Portal Contributor`, `Portal Moderator`, `Portal Admin`, `Portal Server`, their permissions, the `app_role_policies` rows for app `portal`, and the `Portal Server` service user (token from `PORTAL_SERVER_TOKEN`) |
| 4 | `portal-flows.mjs --app-url <origin>` | Adds the portal's `/api/auth/sync-access` call to "ST8 · Reconcile access on memberships" (unreached until `--link-sync`), and the review email Flow (inactive until `--activate-review`). `PORTAL_REVIEW_BCC` sets a silent copy on the review email |
| 5 | `link-legacy-partners.mjs` | Writes a review file of suggested (legacy "User" account, partner) links to `out/` (git-ignored); with `--file <reviewed csv>` it creates the `partner_members` rows and `contributor` memberships for the rows marked `yes` |
| 6 | `portal-integrations.mjs` | Partner integrations (`docs/manage-upgrade-plan.md` §8): the `partner_integrations` collection, the nullable `events.source_integration` field, and create/read/update/delete on the collection for `Portal Server` only. Its checks print the event column types and the rules the import writes under |

```bash
DIRECTUS_TOKEN=… node scripts/directus/portal-schema.mjs
```

`lib.mjs` holds the shared request guard, the diff printer and the admin check.
