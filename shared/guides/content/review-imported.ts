import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'review-imported',
  title: 'Reviewing imported events',
  summary: 'Events a connected calendar brought in: the calendar chips, a first batch, and older imports.',
  audience: 'staff',
  topic: 'Reviewing',
  minutes: 2,
  sections: [
    {
      heading: 'What arrives',
      blocks: [
        {
          type: 'p',
          text: `An organization’s connected calendar sends its events to **${nav('/manage/review')}**. Nothing imported goes live until staff approve it.`,
        },
        {
          type: 'facts',
          facts: [
            { label: 'Mark', value: 'Lists show **Imported** and the calendar service.' },
            { label: 'Sender', value: 'The person who connected the calendar.' },
            { label: 'Timing', value: 'Calendars sync every six hours, or when someone syncs by hand.' },
            {
              label: 'Changed',
              value:
                'An event changed in the calendar comes back for review. If it was live, it is off the site until approved.',
            },
            { label: 'Removed', value: 'An upcoming imported event removed from the calendar is withdrawn for you.' },
          ],
        },
      ],
    },
    {
      heading: 'Approve a first batch',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/review')}** and tap the calendar’s chip, named for the connection and its organization.`,
              icon: 'clipboard-check',
              to: '/manage/review',
            },
            { text: 'Open a few events to check them. Go back to the list.' },
            { text: 'Tap **Select**, then **Select all**.' },
            { text: 'Tap **Approve** with the count, then confirm.', icon: 'check-check' },
          ],
        },
        { type: 'p', text: 'One batch holds 50 events. Repeat for the rest.' },
      ],
    },
    {
      heading: 'Returning an imported event',
      blocks: [
        {
          type: 'note',
          tone: 'caution',
          text: 'Nobody can edit an imported event in Manage. A returned one stays returned until it changes in the other calendar, so say in your note what to change there.',
        },
      ],
    },
    {
      heading: 'Events from the older import',
      blocks: [
        {
          type: 'p',
          text: 'A connection matches events that the older ChamberMaster import brought in for the same organization. It does not add them a second time.',
        },
        {
          type: 'facts',
          facts: [
            { label: 'Not yet live', value: 'A draft or waiting event is linked to the calendar on the next sync.' },
            {
              label: 'Live',
              value: 'Stays as it is, with no **Imported** mark, while its title, date and time match the calendar.',
            },
            { label: 'Live, changed', value: 'Updated, linked and sent back for review.' },
          ],
        },
      ],
    },
  ],
  related: ['review-queue'],
}

export default guide
