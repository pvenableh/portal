# Known issues and judgment calls (QA pass, session 8)

Severity: **High** blocks or endangers launch; **Medium** fix soon; **Low** polish. "Fixed" items are in the commit log
and not repeated here. Everything below was found on the merged `upgrade` branch and left alone, or could not be checked.

## Could not be verified

| What | Why | Where to check |
|---|---|---|
| Signed-in screens (`/manage/*`, the account menu, sign-in itself) | The QA brief forbids signing in. Only the signed-out redirect and the 401 on `/api/manage/*` were exercised. Unit tests cover the rules | Preview deployment, with the three test accounts and `scripts/manage-probe.mjs` |
| Maps (Discover, public investments, partner page), including the new dark style and the CSP | No Mapbox token in the local `.env`, so the maps are hidden | Preview deployment with the new token; check the console for CSP violations |
| A podcast episode page, audio and embeds | No episodes exist (the ST8 source is off without `ST8_DIRECTUS_URL`); only the 404 for an unknown address was tested | After an episode exists |
| Ask SO-TIER | Needs `ANTHROPIC_API_KEY` and the Directus switch; unit tests cover the guards | Preview |
| Journeys on the home page, partner services from `partners_services` | Need `DIRECTUS_SERVER_TOKEN`; the tests ran without it to keep `search_misses` clean. Home uses built-in defaults, partners fall back to `service_one..four` (13 partners for Site Selection either way) | Preview with the token |
| The Vercel build and ISR (`swr` route rules) | Tests ran on Nitro's node preset (`NITRO_PRESET=node-server`), which has the same route rules but not Vercel's ISR | Preview: check no `Set-Cookie` and a cache hit on `/partners` |
| Page transitions by eye | Forward/back and reduced motion were exercised by script (no errors, scroll kept on query changes), not watched | |
| Email delivery | No SendGrid key locally | Preview |

## Open

| Sev | Issue | Notes |
|---|---|---|
| Medium | **Admin token in `insider/.env`** | See the cutover checklist §8 |
| Medium | **Portal Server can create without `submitted_by`** (Directus rule only runs if the field is sent) | Fix in the Studio (cutover §4.5). The app always sends it |
| Medium | **Public can read `submitted_by` / `owner` / `user_created` straight from Directus** on `news` and `development_opportunities` (decision D4) | The portal now strips them from its own responses (`server/utils/directus.ts`). Opaque ids, no names or emails |
| Medium | **CSP allows `'unsafe-inline'` for scripts** | Nuxt's payload and the colour-mode script are inline. Tightening needs nonces (not supported by the Vercel/ISR cache). `script-src` also lists `blob:` for Mapbox workers |
| Low | A CSP "eval" violation is logged in the console on every page | A library (zod 4) probes `new Function` and falls back; harmless. Allowing `'unsafe-eval'` would be worse |
| Medium | **Lighthouse performance on Discover (~70) and a detail page (~75, mobile, simulated slow 4G, no compression locally)** | Dominated by the 1.9 MB (about 0.5 MB gzip) Mapbox GL chunk, which Nuxt prefetches at idle priority, and by full-width photos from Directus. Further gains need the map to load only on interaction ("Show map" button) |
| Low | Search-miss and Ask limits are per server instance in memory (the `/manage` limits use the shared store) | Serverless instances multiply the allowance; the miss route only bumps a counter, and Ask also has the API account's spend cap. Move them to the layer's shared store if abuse appears |
| Low | Rate limiting trusts `X-Forwarded-For` (`clientAddress`) | Correct on Vercel, which overwrites it. Don't deploy behind another proxy without checking |
| Low | `/styleguide` fails axe colour contrast in its side-by-side theme previews (`.dark` subtree inside a light page keeps the page's `ink-muted`) | Hidden, noindex, not in the sitemap. The theme tokens are resolved at `:root`; use `@theme inline` or re-declare per subtree to fix |
| Low | Unselected industry bubbles drop to 45% opacity when another is chosen, below AA contrast for their labels | Intentional dimming; raise to ~70% if it matters |
| Low | Header nav labels are 10-11px caps between 768 and 1279px | Fit is guaranteed (tested 320 to 1440); readability is marginal |
| Low | The home hero lost its `background-attachment: fixed` parallax on large screens | Now a prioritised `<img>` for LCP; iOS ignored the effect anyway |
| Low | `/codes` (QR generator) is still public | Disallowed in `robots.txt`, not in the sitemap, not linked. Remove or protect if staff don't use it |
| Low | The Rebuilding So-Tier nav item is off, so `/rebuilding-so-tier/**` is reachable by address but unlinked | Intended; they are excluded from the sitemap while the flag is off |
| Low | Old `/api/events` changed shape (ChamberMaster-merged to Directus events) | Nothing in the new site calls the old shape; any external consumer would break |
| Low | Directus images are requested through `?width=…&format=webp` (hero, page headers) but cards still use the CMS presets (`small`, `medium`, `large`) | Cheap further win: srcset for card images |
| Info | `Disallow: /api/` in robots.txt | Pages are rendered on the server, so crawlers don't need the API |

## Security review (server/api/**): summary

- Every `/api/manage/*` route starts with `manageContext` (session, 401 without; `Cache-Control: private, no-store`), checks
  ownership in `shared/utils/manage.ts`, validates with zod and rate-limits through the layer's shared store. Cookie is
  `SameSite=Lax`, `HttpOnly`, `Secure`, so cross-site POSTs carry no session.
- Public read routes build their own Directus query (nothing from the browser is passed through), answer 502 instead of
  Directus's error, and now drop `owner`, `user_created`, `user_updated` and `submitted_by`.
- Search validates input (zod, length caps); `miss` is a no-op without the server token, dedups and rate-limits;
  Ask is off without key and switch, JSON and same-origin only, capped, limited and cached.
- The podcast audio proxy only serves files that belong to a published episode, with a validated id and a `Range` regex.
- No token reaches the browser: the public runtime config holds the Directus URL, app URL, Mapbox public token, feature
  flags and st8-auth display values only.
- `.env.example` lists every variable the app and the layer read (platform ones noted).
