import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'submit-listing',
  title: 'Submit a business listing',
  summary: 'Business listings are yours, not an organization’s: how to add one and keep it current.',
  audience: 'everyone',
  topic: 'Submitting',
  minutes: 1,
  sections: [
    {
      heading: 'A listing is yours',
      blocks: [
        {
          type: 'p',
          text: 'A business listing puts a business in the regional directory. It belongs to you, not to an organization, so colleagues can’t edit it.',
        },
      ],
    },
    {
      heading: 'Add a listing',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/new')}** and choose **Business listing**.`,
              icon: 'store',
              to: '/manage/new/business',
            },
            { text: 'Enter the **Business name**. It is the only field you need.' },
            { text: 'Add what else you can, then tap **Send for review**, or **Save draft** to finish later.' },
          ],
        },
        {
          type: 'facts',
          facts: [
            {
              label: 'About',
              value:
                '**What the business does**, **Website** (starting with https://), **Industry** and **Employees**.',
            },
            {
              label: 'Address',
              value: '**Street address**, **Address line 2**, **City**, **State** and **ZIP**.',
            },
            { label: 'Logo', value: 'JPEG, PNG or WebP, up to 8 MB.' },
          ],
        },
      ],
    },
    {
      heading: 'Keep it current',
      blocks: [
        {
          type: 'p',
          text: `Find your listing on the **${nav('/manage')}** and open it to change it.`,
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'Changing a **Live** listing takes it off the site until SO-TIER staff approve it again.',
        },
        { type: 'p', text: 'To take it down, open it and tap **Withdraw**.' },
      ],
    },
  ],
  related: ['photos-and-files', 'returned-items'],
}

export default guide
