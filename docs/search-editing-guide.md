# Search and Ask SO-TIER: editing guide

For ST8 staff. Everything here is edited in Directus (manage.so-tier.com); nothing needs a deploy. Changes show up on
so-tier.com within about five minutes (the search index is rebuilt on that rhythm).

## How search works

A visitor types a word or a whole question ("I need help finding a site for my business"). The site looks for each
important word in the content below and ranks matches by where the word was found. **The words you write in the "need"
and "search phrases" fields count most**, then titles, then the text of the page itself. No AI is involved in this part.

On top of that, an optional short answer ("Ask SO-TIER") can appear above the results for question-like searches. It
is written by an AI from the top search results only. If the site's content does not cover the question, it says so.

What is searched (published items only): services, partners, journeys, public investments, development opportunities,
upcoming events, news, industries, regional assets (name, category and county only), podcast episodes and the main
pages.

## Making something easier to find: phrases

Most searches that miss do so because the visitor's words differ from ours. Add the visitor's words.

| Where | Field | What to write |
|---|---|---|
| Partner Categories (the 14 services) | **Need** | One sentence in the visitor's voice: "I need help finding a site for my business". Shown under the service and used as an example question. |
| | **Search phrases** | Other ways people ask for it: "relocate my company", "land for my plant", "commercial real estate". One tag per phrase. |
| Partners | **Search phrases** | Words that should find this partner but are not in its name: "glass makers", "Corning". |
| Journeys | **Search phrases** | Other ways to ask the same question. |
| Podcast Episodes | **Search phrases** | Topics and guest names. |

Tips:

- Write phrases the way a visitor would say them, not the way we would. Short is fine ("tax credits").
- You don't need every spelling or plural. Matching is by word, and "relocate" also finds "relocating".
- Don't repeat the title; it is already searched.
- If a field is empty the site uses a built-in set of phrases for the 14 services, so nothing breaks. What you write is
  added to those. The **Need** line you write replaces the built-in one.

## Journeys: the "I want to…" questions

Collection **Journeys**. Each is a question tile for the home page and also a search result.

- **Question**: in the visitor's voice, "I want to grow my business".
- **Description**: one line underneath.
- **Destination**: where it goes. A path on the site (`/partners?need=site-selection`) or a full web address.
- **Next step label / URL**: the call to action at the end of the destination page.
- **Status**: only **Published** journeys show. **Sort** sets the order.
- Published journey questions also appear as the example questions under the search box.

Service links use the service name in lower case with hyphens: Site Selection is `site-selection`, Incentives & Capital is
`incentives-capital`, Talent Connection / Workforce is `talent-connection-workforce`.

## The AI switch

Ask SO-TIER is on only when **both** are true:

1. The site has an Anthropic API key (set by the developers in Vercel; you can't see or change it).
2. In Directus, **Portal Globals → "Ask AI enabled"** is switched on.

Switching it off in Directus stops the answers within about 30 seconds, with no deploy. Search keeps working exactly as
before. If the key is missing, the answers are off whatever the switch says.

Limits protect cost: each visitor can ask a handful of questions per minute and a daily cap, and repeated questions are
answered from a short-lived memory. Questions are not stored.

## Reading the misses

Collection **Search Misses** lists searches that found **nothing**, one row per query:

- **Query**: what the visitor typed. **Count**: how many times. **First seen / Last seen**.
- Sort by **Count** to see what to fix first.
- For each one, decide: is there content that should have matched? Add the visitor's words as a phrase on the right
  service, partner or journey. Is there no content for it at all? That is a gap worth passing on to the board.
- Tick **Resolved** once handled and put a line in **Staff note**. (Ticking it doesn't hide it from search; it is only
  for your own tracking.)

Only the text is stored. Nothing about the visitor (no address, no device) is kept. Queries that find something are
never logged.

## If search seems wrong

- **A new item doesn't show**: check its Status is Published (events must also be today or later). Wait five minutes.
- **A partner doesn't appear under a service**: the service must be ticked on the partner (Partners → Services).
- **The same wrong result keeps winning**: its phrases are too broad. Remove the generic words from its search phrases.
- Anything else: tell the developers the exact words you searched.
