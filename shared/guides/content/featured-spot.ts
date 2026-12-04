import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'featured-spot',
  title: 'Ask for a featured spot',
  summary: 'How to ask for a featured spot on the site, and what happens next.',
  audience: 'everyone',
  topic: 'Submitting',
  minutes: 1,
  sections: [
    {
      heading: 'Ask for a spot',
      blocks: [
        { type: 'p', text: 'A featured spot is a highlighted card on the Discover page.' },
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/new')}** and choose **Featured spot**.`,
              icon: 'sparkles',
              to: '/manage/new/promotion',
            },
            { text: 'Enter a **Headline**. It is the only field you need.' },
            { text: 'Add what else you can, then tap **Send for review**, or **Save draft** to finish later.' },
          ],
        },
      ],
    },
    {
      heading: 'The fields',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'Headline', value: 'Up to 200 characters. Discover shows the first 120.' },
            {
              label: 'Short description',
              value: 'One or two sentences, up to 300 characters. Discover shows the first 280.',
            },
            {
              label: 'Who it’s for',
              value: '**Chamber of commerce**, **Small business**, **Media partner** or **Other**.',
            },
            {
              label: 'Where on Discover',
              value: '**Featured** or **Spotlight**. Left empty, it goes in **Featured**.',
            },
            { label: 'Link', value: '**Link** and **Button text**. Keep the button text to 40 characters.' },
            { label: 'Dates', value: '**Show from** and **Show until**, both optional.' },
            { label: 'Image', value: 'JPEG, PNG or WebP, up to 8 MB.' },
          ],
        },
      ],
    },
    {
      heading: 'What happens next',
      blocks: [
        {
          type: 'p',
          text: 'SO-TIER staff publish it or send it back with a note. A published spot shows from its first date through its last. Without dates, it has no start or end.',
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'Changing a **Live** spot takes it off the site until staff approve it again.',
        },
      ],
    },
  ],
  related: ['photos-and-files', 'returned-items', 'organization-content'],
}

export default guide
