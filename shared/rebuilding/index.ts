/**
 * The "Rebuilding So-Tier" page's text and what the page route returns.
 *
 * There is no long-form content collection for this page yet, so the words live in `REBUILDING_FALLBACK` below. Every
 * block marked `placeholder: true` is stand-in copy that says what the section is for and makes no claim about the
 * region (no figures, names or quotes); the page shows a "Draft copy" chip on it until staff write the real text.
 * When a content singleton exists (the fields are in docs/rebuilding-and-podcasts.md), `server/api/rebuilding.get.ts`
 * fills this same shape from it and the page does not change.
 */

export interface RebuildingBlock {
  heading: string
  /** Plain paragraphs, in order. */
  paragraphs: string[]
  /** True while the words are a stand-in. */
  placeholder: boolean
}

export interface RebuildingProject {
  id: number
  name: string
  sponsor: string | null
  yearAwarded: string | null
  amount: string | null
}

export interface RebuildingContent {
  hero: { title: string; caption: string; imageUrl: string | null; placeholder: boolean }
  story: RebuildingBlock
  podcast: RebuildingBlock
  housing: RebuildingBlock
  infrastructure: RebuildingBlock
  /** Real figures from the `projects` collection (category "Asset / Infrastructure Development"). */
  investments: { count: number; examples: RebuildingProject[] }
}

export const REBUILDING_FALLBACK: Omit<RebuildingContent, 'investments'> = {
  hero: {
    title: 'Rebuilding So-Tier',
    caption:
      'The story of how the Southern Tier is rebuilding: the homes, the infrastructure and the people behind them.',
    imageUrl: null,
    placeholder: true,
  },
  story: {
    heading: 'The story so far',
    paragraphs: [
      'Draft copy: an introduction to the region’s rebuilding goes here, written by Southern Tier 8 staff.',
      'It will tell how the eight counties are working together on housing and infrastructure, and point visitors to the episodes, partners and public investments below.',
    ],
    placeholder: true,
  },
  podcast: {
    heading: 'The Rebuilding So-Tier podcast',
    paragraphs: [
      'Conversations with the people rebuilding the region. Listen here, or share your own: partners and members can submit an episode for review.',
    ],
    placeholder: false,
  },
  housing: {
    heading: 'Housing',
    paragraphs: [
      'Draft copy: a short account of the region’s housing work goes here, with who to talk to and what is available.',
    ],
    placeholder: true,
  },
  infrastructure: {
    heading: 'Infrastructure',
    paragraphs: [
      'Draft copy: a short account of the region’s infrastructure work goes here: roads, water, broadband and the sites that make growth possible.',
    ],
    placeholder: true,
  },
}
