# Home page and partner finder: staff guide

What the home page, `/partners` and each partner's page show, and where to change it in Directus (`manage.so-tier.com`).
Changes appear within about five minutes (the site keeps a short cache). Nothing here needs a developer.

## Home page

### The question tiles ("What brings you here?")

Edit the **Journeys** collection. Each published journey is one tile, in the order of its **sort** field.

| Field | What it does |
|---|---|
| `question` | The tile's title, in the visitor's words ("Are you looking to relocate?"). |
| `description` | One line under the question. Optional. |
| `icon` | A [Lucide](https://lucide.dev/icons) icon name such as `map`, `building-2`, `handshake`. Blank or invalid falls back to a compass. |
| `destination` | Where the tile goes: a page on the site (`/partners`, `/partners?need=site-selection`, `/manage`) or a full `https://` address (opens in a new tab). |
| `status` | Only **published** journeys show. |

While **no** journey is published, the site shows a built-in set (discover the region, relocate, grow my business, find a
partner or service, promote my business, invest, events and news). Publishing even one journey replaces the whole built-in
set, so add all the tiles you want. The same journeys feed the example questions under the search field and the search
results. `/manage` is the sign-up and workspace page: point "promote my business" there.

### The search field and example questions

The field searches everything on the site (see `docs/search-editing-guide.md`). The example questions under it come from
journeys first, then from each service's **need** line (below), then built-in examples.

### The numbers

The "region in numbers" cards are live counts: upcoming published events, published regional assets, partners, parks and
trails, craft beverage makers, and published development opportunities. They update by themselves when you publish or
unpublish rows. A figure that cannot be read is left out, never shown as zero. The cards link to the page that lists the
things counted.

### Public investments

The three newest public investments (any status except archived) appear near the bottom. Manage them in **Projects**.

## Partner finder (`/partners`)

### Services (the chips)

Edit **Partner Categories** (these are the 14 services). Only **published** ones show.

| Field | What it does |
|---|---|
| `name` | The chip's label. Its web address piece is made from it: "Incentives & Capital" becomes `incentives-capital`. **Renaming a service changes its links** (`/partners?need=…`), so rename rarely. |
| `need` | One sentence in the visitor's voice ("I need help finding a site for my business"). Shown under the chip when it is selected, and used as an example question and a search phrase. |
| `description` | Shown instead of `need` when there is no `need` line. |
| `search_phrases` | Extra words people use for this service ("funding", "grants"). These help the sentence box and the site search find it. |
| `sort` | Order of the chips. |

The number on each chip is how many published partners offer that service. It is counted for you.

### Which partners offer which service

Edit **Partners → Services** on the partner (the `partners_services` list). A partner can offer any number of services.
The older fields `service_one` to `service_four` are only used if the list is empty for every partner.

### Choosing services

Visitors choose one or more services (or type what they need and tap a suggestion). Every partner offering **any** of the
chosen services is listed; partners offering more of them come first and are marked "Offers 2 of your 3". The page address
holds the choices (`/partners?need=site-selection,incentives-capital`), so a filtered list can be bookmarked, shared or
linked from an email or a journey. The "Type of organization" chips filter by the partner's **category** (Chamber,
Economic Developer, Planner, Regional, Start Up Assistance, Tourism, Workforce).

There is no county filter: partners do not have a county field today. If you want one, ask for a `county` field on
partners and it can be added.

## A partner's page (`/partners/<slug>`)

The page shows only **published** partners and only appears for partners that have a **slug** (the last part of the
address; fill it in as lower-case words joined by hyphens: `commerce-chenango`). A partner without a slug still appears
in the finder, just without a link to a page. An unknown or unpublished slug shows "Partner not found".

| What shows | Where it comes from |
|---|---|
| Logo, name, categories | `logo`, `partner`, `category` |
| About | `description` (simple formatting only: paragraphs, lists, bold, links) |
| How they can help | Their services; each links back to the finder for that service |
| Website, phone, email | `website`, `phone`, `email` |
| Address and "Get directions" | `address`, `address_two`, `city`, `state`, `zip` |
| Map | `location` (a point on the map). The map shows only when the site has a Mapbox key; the address and directions link always show |
| Upcoming events | **Events** with this partner chosen, status published, date today or later (up to 12) |
| Development opportunities | **Development Opportunities** that list this partner, status published (up to 12) |

Private fields (the owner of a row, who submitted it, member accounts) are never shown.

## Quick checks after you edit

1. Open `/partners?need=<slug>` for the service you changed and check the count matches the chip.
2. Open the partner's page and click each service chip.
3. If something did not change, wait five minutes and reload; the site caches Directus for that long.
