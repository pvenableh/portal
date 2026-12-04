import type { Guide } from '../types'
import { nav } from '../nav'

// The pattern for every guide (docs/manage-guides-plan.md §3, §4): second person, present tense, short sentences,
// sentence case, under two minutes. Name controls exactly as the screen does, in `**…**`; take navigation labels from
// `nav()`. Facts come from docs/accounts.md and the page described; never mention Directus, tokens, policies or the
// Studio. A section with `audience` is shown only to those readers.
const guide: Guide = {
  slug: 'welcome',
  title: 'Welcome to Manage',
  summary: 'What Manage is for, where things are, and how review works.',
  audience: 'everyone',
  topic: 'Start here',
  minutes: 2,
  sections: [
    {
      heading: 'What Manage is',
      blocks: [
        {
          type: 'p',
          text: 'Manage is where you share events, business listings, podcast episodes and featured spots with SO-TIER, and follow each one until it is on the site.',
        },
        {
          type: 'p',
          text: 'Your Southern Tier 8 account is the same one you use on Industry Insider and the Summit.',
        },
      ],
    },
    {
      heading: 'Where things are',
      blocks: [
        {
          type: 'facts',
          facts: [
            {
              label: 'Work',
              value: `**${nav('/manage')}** shows what needs you and what you sent. **${nav('/manage/new')}** starts something new.`,
            },
            {
              label: 'Organization',
              value: `Shows when you act for an organization: its **${nav('/manage/partner')}** and **${nav('/manage/partner/integrations')}**.`,
            },
            {
              label: 'You',
              value: `**${nav('/manage/profile')}** holds your name and photo. **${nav('/manage/help')}** has every guide.`,
            },
          ],
        },
      ],
    },
    {
      heading: 'For SO-TIER staff',
      audience: 'staff',
      blocks: [
        {
          type: 'p',
          text: `The Staff area adds **${nav('/manage/review')}**, where you approve or return what people send, and **${nav('/manage/people')}**, where you link people to organizations.`,
        },
      ],
    },
    {
      heading: 'For admins',
      audience: 'admin',
      blocks: [
        {
          type: 'p',
          text: `**${nav('/manage/activity')}** lists everything that happened in Manage, newest first. You can also publish, unpublish or archive an organization.`,
        },
      ],
    },
    {
      heading: 'How review works',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/new')}**, or tap **New** on the overview, and choose what you are sharing.`,
              icon: 'square-pen',
              to: '/manage/new',
            },
            { text: 'Fill in the form. **Save draft** keeps it for later.' },
            { text: 'Tap **Send for review** when it is ready. Its status turns to **In review**.' },
            { text: 'SO-TIER staff publish it and its status turns to **Live**, or they send it back with a note.' },
          ],
        },
        {
          type: 'facts',
          facts: [
            { label: 'Draft', value: 'Saved, not sent. Nobody reviews it yet.' },
            { label: 'In review', value: 'Waiting for SO-TIER staff.' },
            { label: 'Live', value: 'On the site. Saving a change takes it off until staff approve it again.' },
            { label: 'Returned', value: 'Sent back with a note. Fix it and send it again.' },
            {
              label: 'Withdrawn',
              value:
                'Taken off by you. It leaves your lists, so tap **Reopen as a draft** before you leave its page to bring it back.',
            },
          ],
        },
      ],
    },
    {
      heading: 'Your organization’s page is different',
      audience: 'partner',
      blocks: [
        {
          type: 'note',
          tone: 'caution',
          text: 'Changes to your organization’s profile, logo and services go live as soon as you save. Its events, stories and other items still go through review.',
        },
      ],
    },
    {
      heading: 'Where return notes appear',
      blocks: [
        {
          type: 'p',
          text: 'When staff send something back, it moves to **Needs your changes** at the top of the overview, with the start of their note.',
        },
        {
          type: 'p',
          text: 'Open it to read the whole note on its edit page. The note stays there until you send it again.',
        },
        { type: 'link', label: 'When something comes back', guide: 'returned-items', icon: 'undo-2' },
      ],
    },
  ],
  related: ['submit-event', 'returned-items', 'your-profile', 'organization-page', 'review-queue'],
}

export default guide
