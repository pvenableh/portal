import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'activity',
  title: 'Activity',
  summary: 'What the Activity page shows, and what it can’t.',
  audience: 'admin',
  topic: 'People and activity',
  minutes: 1,
  sections: [
    {
      heading: 'What you see',
      blocks: [
        {
          type: 'p',
          text: `**${nav('/manage/activity')}** lists what happened in Manage, newest first, grouped by day. It is for reading only.`,
        },
        {
          type: 'facts',
          facts: [
            {
              label: 'Items',
              value: 'Sent for review, approved, returned, taken down and withdrawn, with any return note.',
            },
            { label: 'Organizations', value: 'Profile edits, and publish, unpublish or archive.' },
            {
              label: 'Calendars',
              value: 'Connection changes appear as profile edits, with a note saying what changed.',
            },
            { label: 'People', value: 'Who was linked or unlinked.' },
          ],
        },
        { type: 'link', label: 'Open Activity', to: '/manage/activity', icon: 'activity' },
      ],
    },
    {
      heading: 'Counts and filters',
      blocks: [
        {
          type: 'p',
          text: '**Last 30 days** counts what was sent, approved and returned, plus profile edits and people linked. **Waiting now** is what is in review today and opens the queue.',
        },
        {
          type: 'steps',
          steps: [
            { text: 'Tap a count to show only that. Tap it again to clear it. The list is not limited to 30 days.' },
            { text: 'Narrow the list with the **Everything** and **All kinds** menus.', icon: 'list-filter' },
            { text: 'Tap a person’s name to see their activity.', icon: 'user-round' },
            { text: 'Tap **Clear filters** to start over.' },
          ],
        },
        { type: 'p', text: '**Show older activity** at the foot loads more.' },
      ],
    },
    {
      heading: 'What it can’t tell you',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'Unlinking', value: 'Who removed a link. The line reads **Someone**.' },
            {
              label: 'Link history',
              value: 'Earlier links. Each person and organization has one line, showing the latest change.',
            },
            { label: 'Invitations', value: 'A join link nobody has accepted yet.' },
            { label: 'Outside Manage', value: 'Changes staff make anywhere else.' },
          ],
        },
      ],
    },
  ],
  related: ['review-queue', 'people', 'organization-status'],
}

export default guide
