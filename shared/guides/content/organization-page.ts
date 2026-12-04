import type { Guide } from '../types'
import { nav, navShort } from '../nav'

const guide: Guide = {
  slug: 'organization-page',
  title: 'Your organization’s page',
  summary: 'Profile, logo and services: what owners and editors change, and why it goes live at once.',
  audience: 'partner',
  topic: 'Your organization',
  minutes: 2,
  sections: [
    {
      heading: 'Changes go live at once',
      blocks: [
        {
          type: 'note',
          tone: 'caution',
          text: 'Nobody reviews changes to your organization’s profile, logo or services. They go live as soon as you tap **Save profile**.',
        },
        { type: 'p', text: 'Owners and editors can both make them.' },
      ],
    },
    {
      heading: 'Edit the page',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/partner')}** under Organization. On a smaller screen it is called **${navShort('/manage/partner')}**.`,
              icon: 'building-2',
              to: '/manage/partner/:org',
            },
            { text: 'Choose **Profile & services**.', icon: 'building-2' },
            { text: 'Make your changes.' },
            { text: 'Tap **Save profile**.' },
          ],
        },
      ],
    },
    {
      heading: 'What you can change',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'Profile', value: '**Organization name** and **About**.' },
            { label: 'Contact', value: '**Email**, **Phone** and **Website** (starting with https://).' },
            {
              label: 'Address',
              value: '**Street address**, **Address line 2**, **City**, **State** and **ZIP**.',
            },
            { label: 'Logo', value: 'JPEG, PNG or WebP, up to 8 MB.' },
            { label: 'Services', value: 'What visitors can come to you for. Choose up to 8.' },
            {
              label: 'Search phrases',
              value: 'What someone might type to find you. One per line, up to 20.',
            },
          ],
        },
      ],
    },
    {
      heading: 'Check your work',
      blocks: [
        {
          type: 'p',
          text: '**View page** opens your public page, when it is published. **Recent changes** lists earlier edits.',
        },
        {
          type: 'p',
          text: 'The **People** tab shows who looks after your organization. To add or remove someone, ask SO-TIER staff.',
        },
      ],
    },
  ],
  related: ['organization-content', 'photos-and-files', 'connect-calendar'],
}

export default guide
