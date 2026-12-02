# Rebuilding So-Tier and the podcast: staff guide

**In short:** `/rebuilding-so-tier` tells the story of the region's rebuilding and is where the podcast lives. Episodes come
from two places and appear together, newest first: the original "Rebuilding So-Tier" episodes on the Southern Tier 8
website's Directus, and episodes that partners and members submit through `/manage` on this portal.

## Where episodes come from

| Source | Where staff edit it | What shows |
|---|---|---|
| ST8 website's Directus (`manage.southerntier8.org`) | **Podcast Episodes** there, as described in that site's editing guide | Published episodes with an audio file or a YouTube/Spotify link |
| The portal's Directus (`manage.so-tier.com`) | **Podcast Shows** and **Podcast Episodes** (partners submit through `/manage/new/podcast`) | Published shows and episodes with an MP3 or a YouTube/Spotify link |

Edit the original episodes in one place only: the ST8 site's Directus. Do not copy them into the portal's collections, or
they would appear twice.

Changes show within about five minutes (the site keeps the list for that long).

The ST8 source is switched on by the `ST8_DIRECTUS_URL` environment variable (`https://manage.southerntier8.org`). Leave it
empty and only the portal's own episodes show. The ST8 Directus allows public reads, so no token is needed; if that ever
changes, set `ST8_DIRECTUS_TOKEN` to a read-only token made for this purpose (never the ST8 site's own).

## Reviewing partner submissions

Partners and members submit from `/manage` (Submit, then Podcast). A submission arrives with status **in review** and
is invisible to the public. Staff review it in `/manage/review` (or in the Studio):

1. Check the title, summary, audio or link, and the transcript.
2. **Approve** to publish it, or **return** it with a note. The submitter sees the note.
3. To take one down later, **unpublish** or archive it. Nothing is deleted.

Uploaded audio is limited to 4 MB. An episode with no playable audio or recognised link is not listed, even when
published: it needs an MP3 or a YouTube or Spotify link.

## Adding a show or episode yourself (portal Studio)

**Podcast Shows:** `title`, `slug`, `description`, `cover`, optional `partner`. Status must be **published**. A show only
appears on the site when it has published episodes; the show filter appears when there is more than one show.

**Podcast Episodes:** `title`, `slug` (used in the address `/rebuilding-so-tier/podcast/<slug>`; keep it short and don't change it
after publishing), `show`, `summary`, then **one** of `audio` (MP3) or `embed_url` (a YouTube or Spotify link). Add
`published_on`, `duration_seconds`, `image`, `transcript` and the `partner` to credit; the credit links to the partner's page.
If both audio and a link are given, the audio plays.

A transcript gets its own section on the episode page. Leave it empty if there isn't one.

## What the page does

- **Audio**: a player with play and pause, 15 seconds back, 30 forward, a seek bar and speed (0.75× to 2×). It remembers where a
  listener stopped, per episode, in their own browser. While they move between the section's pages (story, list, episodes), audio
  keeps playing and a small bar shows what is on. It stops when they leave the section.
- **YouTube and Spotify**: nothing loads from those sites until the visitor presses play.
- **Search**: portal episodes are in site search and link to their episode page. (The ST8-instance episodes are not in search yet.)

## Editing the page's text

The page has no long-form content collection yet. Its words are the starting copy in `shared/rebuilding/index.ts`, and
every block marked as a stand-in shows a **Draft copy** note until it is replaced. Two things already come from Directus:

- **The hero**: add a row to **Pages** with `page` = `rebuilding-so-tier`, a `caption` and a `background_image`. A `caption`
  replaces the introduction under the title and removes the "Draft" note there.
- **Infrastructure investments**: the count and three examples are read from **Projects** in the category "Asset /
  Infrastructure Development". Edit them as usual in Projects. There is no housing category, so no housing figure is shown.

### To make the rest editable: a `rebuilding_page` singleton

Not created yet (the production Directus is shared and changes are made deliberately). When wanted, a singleton with these
fields lets staff edit every block; the route `server/api/rebuilding.get.ts` would read it into the same shape:

| Field | Type | Used for |
|---|---|---|
| `hero_caption`, `hero_image` | text, file | Hero (instead of the `pages` row) |
| `story_heading`, `story_body` | string, rich text | "The story so far" |
| `podcast_heading`, `podcast_intro` | string, text | Podcast section lead-in |
| `housing_heading`, `housing_body` | string, rich text | Housing |
| `infrastructure_heading`, `infrastructure_body` | string, rich text | Infrastructure |
| `housing_link_label`, `housing_link_url` (optional) | string | A "read more" link for housing |

It needs public read access, or the Portal Server account's.

## Hidden for now, and the Housing callout

The Rebuilding So-Tier section is switched off (`features.rebuilding` is false in `nuxt.config.ts`): no nav item, but the
pages still work if you know the address. Turn it on with `NUXT_PUBLIC_FEATURES_REBUILDING=true`.

For the home page there is a **Housing callout** (`<HousingCallout />`, `app/components/housing/`). It mirrors the banner on
the ST8 website's home page: edit it once in the ST8 Directus (Site Pages > Housing > Home Page Banner: on/off, title, text,
image). It links to `https://southerntier8.org/economic-development-programs/housing` in a new tab (set `ST8_SITE_URL` to
change the origin) and needs `ST8_DIRECTUS_URL`. It is not an iframe: a native block matches the portal's look and doesn't
depend on the ST8 site allowing itself to be framed. To place it, add `<HousingCallout />` to the home page.
