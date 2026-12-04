import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'returned-items',
  title: 'When something comes back',
  summary: 'Reading a return note, fixing and sending again, withdrawing and reopening.',
  audience: 'everyone',
  topic: 'Submitting',
  minutes: 2,
  sections: [
    {
      heading: 'Read the note',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `On the **${nav('/manage')}**, look under **Needs your changes**.`,
              icon: 'layout-dashboard',
              to: '/manage',
            },
            { text: 'Open the item. It is marked **Returned**.' },
            {
              text: 'Find **Returned by SO-TIER staff** under **Review**. On smaller screens it is below the form.',
            },
          ],
        },
      ],
    },
    {
      heading: 'Fix it and send it again',
      blocks: [
        {
          type: 'steps',
          steps: [{ text: 'Make the changes the note asks for.' }, { text: 'Tap **Send for review**.' }],
        },
        {
          type: 'p',
          text: 'Not finished? Tap **Save draft**. The note stays until you send the item again.',
        },
      ],
    },
    {
      heading: 'Changing something in review or live',
      blocks: [
        {
          type: 'facts',
          facts: [
            {
              label: 'In review',
              value: 'You can still change it. **Save draft** takes it out of review.',
            },
            {
              label: 'Live',
              value: 'Saving any change takes it off the site. It shows again after staff approve it.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Staff can also take a live item off the site. It goes back to your drafts.',
        },
      ],
    },
    {
      heading: 'Withdraw and reopen',
      blocks: [
        {
          type: 'p',
          text: '**Withdraw** takes an item out of review or off the site. It happens as soon as you tap it.',
        },
        {
          type: 'p',
          text: 'A withdrawn item moves to **Live and withdrawn** at the foot of the overview. To bring it back, open it and tap **Reopen as a draft**.',
        },
      ],
    },
  ],
  related: ['welcome', 'photos-and-files', 'organization-content'],
}

export default guide
