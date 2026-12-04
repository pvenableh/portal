import type { Guide } from '../types'

// Stub: no sections yet, so it is hidden everywhere. Written by session G2 or G3 (docs/manage-guides-plan.md §4, §8);
// follow welcome.ts as the pattern.
// Owners (and staff) connect; editors see a connection's status only. Put the owner-only sections behind
// `audience: 'owner'` so editors read the status part (docs/manage-guides-plan.md §4).

const guide: Guide = {
  slug: 'connect-calendar',
  title: 'Connect your calendar',
  summary: 'Bring events in from ChamberMaster or a calendar feed, and what to do when a connection needs attention.',
  audience: 'partner',
  topic: 'Your organization',
  minutes: 2,
  sections: [],
  related: [],
}

export default guide
