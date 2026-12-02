# Discover, featured spots and the content pages: staff guide

Who this is for: ST8 staff who edit the so-tier.com content pages in the Directus Studio (manage.so-tier.com), and
whoever reviews "Feature your business" requests. No code is needed for anything here.

## Featured spots on Discover

A featured spot is a free listing on the Discover page for a chamber of commerce, a small business or a media partner.
It always carries a "Featured" label, so visitors know it is a listing and not an editorial pick. There are no payments
in this first version.

### How a spot gets there

1. **Submit.** A partner or member signs in at so-tier.com/manage, chooses "Featured spot" and fills in the title, a
   short blurb, an image, the link and button label, the kind, and (optionally) the dates. It saves as a **draft**. When
   they press submit it becomes **in review**.
2. **Review.** Staff review it in so-tier.com/manage under Review (or in the Studio, collection **Promotions**). Staff
   can return it with a note (it goes back to draft and the submitter sees the note), or publish it. Only staff can
   publish. Nothing a member submits is visible on the public site until it is published.
3. **Schedule.** A published spot is shown only while today is inside its dates. **Starts on** and **Ends on** are both
   optional and both inclusive: leave Starts empty to show it right away, leave Ends empty to keep it up until staff
   unpublish it. Dates use the region's time zone (New York), so a spot that ends on 15 March is live until midnight
   that night.
4. **Place.** The **Placement** field decides where it appears:

   | Placement | Where it shows |
   |---|---|
   | `discover_featured` (default) | In the grid of cards under "Local favorites to visit and support" |
   | `discover_spotlight` | A wide card above that grid. Use it for one or two spots at a time |

   A spot with no placement is treated as `discover_featured`.
5. **Order.** Spots appear in the order of the **Sort** field, lowest first. Spots with no sort come last, then the
   earliest start date first. To move a spot up, give it a lower sort number in the Studio.

Changes show up on the site within about five minutes. A spot whose end date has passed disappears the same day without
anyone doing anything.

### What the public sees, and what stays private

The page shows the title, the blurb (plain text, 280 characters at most), the image, the kind (Chamber of commerce, Small
business, Media partner, Community), the partner's name, and a button to the link. It never receives who submitted it,
its review status, review notes or any dates other than start and end. Only web addresses (http or https) are linked.

If no spot is live, the Featured band is replaced by a single "Feature your business" call to action that leads to
so-tier.com/manage. When spots are live, the same call to action is the last tile in the grid.

### Checking a spot

Open so-tier.com/discover-southern-tier after about five minutes. If it is missing, check, in this order: the status is
**published** (not in review), today is inside Starts on and Ends on, the placement is one of the two above, and the
title is not empty.

## What staff edit to change each page

| Page | What you change, and where |
|---|---|
| All content pages' hero | **Pages** collection: the title word (the "Authentic" in "So Authentic"), the caption and the background photo. The line under the title (for example "What is there to see and do across the Southern Tier?") is part of the page design; ask the web team to change it |
| Discover: places on the map | **Assets**: name, category, address, county, website, image, location. A place without a location is not on the map. The county filter uses the **County** field, so fill it in. Categories come from the data; new categories show up as new chips (they get a grey-blue dot until the web team gives them a colour) |
| Discover: featured band | **Promotions**, as above |
| Discover: "Elevate your mind" | **Assets** with category "University / College" and an image |
| Events | **Events**. Only **published** events show, and only today and later unless the visitor chooses "Past". Fill in **County** and **Category** (business or fun) to make the filters useful; events without them still show under "All" |
| News and stories | **News**: only published stories. The year filter uses **Date published**. A story with an external link opens that article in a new tab |
| Industries | **Industries** and their statistics (one number per county). The colour is the circle and dot colour |
| Public investments | **Projects**: category, county (many allowed), year awarded, investment amount, location. Archived and draft projects are hidden |
| Development opportunities | **Development opportunities**: only published ones. The type drives the filter chips. The partners attached to an opportunity are the contacts shown on its page |

### Events that members submit

Members and partners can submit events from so-tier.com/manage. An event stays **in review** (hidden from every public
page, including the calendar) until staff publish it.

## How the filters behave (for support questions)

- Filters are in the address bar (`?county=Tioga&category=Golf`), so a link or a reload keeps them. Press "Clear
  filters" to remove them.
- On Discover, the list beside the map shows the places in the part of the map you are looking at. Zoom out to see more;
  picking a place from the list flies the map to it and keeps the list as it was.
- On phones, Discover's list opens from the "List" button as a sheet.
- A visitor never needs an account to browse any of these pages.

## For developers

- Public read route: `GET /api/promotions` (`server/api/promotions.get.ts`). It reads `promotions` as the Portal Server
  account (the public role cannot), with a fixed field list in `server/utils/promotions.ts`: no `submitted_by`, status or
  stamps are requested. The rows are cached for five minutes; the date rule runs on every request.
- Without `DIRECTUS_SERVER_TOKEN` the route returns empty lists and Discover shows only the call to action.
- Rules and tests: `tests/discover/` (live-today rule, public fields, placement and order, events, place filters).
- To try the band locally without creating a record in production, render `PromotionsBand` with a local object (see
  `app/components/promotions/PromotionsBand.vue`); do not create test promotions in the live Directus.
