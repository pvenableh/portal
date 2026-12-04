import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'your-profile',
  title: 'Your profile',
  summary: 'Your name and photo, and where they show.',
  audience: 'everyone',
  topic: 'Start here',
  minutes: 1,
  sections: [
    {
      heading: 'One account',
      blocks: [
        {
          type: 'p',
          text: 'Your profile works on SO-TIER, Industry Insider and the Summit. A change here shows on all of them.',
        },
      ],
    },
    {
      heading: 'Your name and details',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: `Open **${nav('/manage/profile')}**.`, icon: 'user-round', to: '/manage/profile' },
            { text: 'Fill in **First name**, **Last name**, **Job title**, **Company** or **Website**.' },
            { text: 'Tap **Save profile**.' },
          ],
        },
      ],
    },
    {
      heading: 'Your photo',
      blocks: [
        {
          type: 'p',
          text: 'Tap **Add a photo** or **Change photo** and choose a JPEG, PNG or WebP image. **Remove** takes it off. Both happen at once, without **Save profile**.',
        },
      ],
    },
    {
      heading: 'Where they show',
      blocks: [
        { type: 'p', text: 'SO-TIER staff see your name on what you send them.' },
        {
          type: 'p',
          text: 'If you act for an organization, its people see your name and photo on its **People** tab.',
        },
      ],
    },
    {
      heading: 'Email and password',
      blocks: [{ type: 'p', text: 'Your email and password are changed from the sign-in page.' }],
    },
  ],
  related: ['welcome', 'photos-and-files'],
}

export default guide
