import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'people',
  title: 'People',
  summary: 'Link someone to an organization by email or a join link, as owner or editor, and unlink them.',
  audience: 'staff',
  topic: 'People and activity',
  minutes: 2,
  sections: [
    {
      heading: 'Link someone',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: `Open **${nav('/manage/people')}**.`, icon: 'users', to: '/manage/people' },
            { text: 'Enter their **Email**. Choose a **Partner** and a **Role**.' },
            { text: 'Tap **Link or invite**.', icon: 'link' },
          ],
        },
        {
          type: 'p',
          text: 'If they have an account, they are linked at once. They can manage the organization the next time they open Manage.',
        },
        {
          type: 'facts',
          facts: [
            {
              label: 'Editor',
              value: 'Edits the organization’s page and its content. Sees calendar connections, but can’t change them.',
            },
            { label: 'Owner', value: 'Everything an editor does, and manages calendar connections.' },
          ],
        },
        { type: 'p', text: 'To change someone’s role, link them again with the new one.' },
      ],
    },
    {
      heading: 'Someone without an account',
      blocks: [
        {
          type: 'p',
          text: 'The same form makes a join link and tries to email it. When it goes, you see **Invitation sent.** **Copy link** lets you send it yourself.',
        },
        {
          type: 'facts',
          facts: [
            { label: 'Lasts', value: '14 days.' },
            {
              label: 'Works for',
              value: 'That email address only. They create an account or sign in, then tap **Accept**.',
            },
            { label: 'Until then', value: 'Nothing is saved, so they don’t appear in your lists.' },
          ],
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'Copy the link before you leave the page. If the invitation was not sent, send the link yourself.',
        },
      ],
    },
    {
      heading: 'Find people',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'Linked', value: 'People who act for an organization.' },
            {
              label: 'Everyone',
              value: 'Everyone with a SO-TIER account here, linked or not. **Link** fills in their email.',
            },
            {
              label: 'Organizations',
              value: 'Each organization and its people. **Link someone** picks it in the form.',
            },
          ],
        },
        {
          type: 'p',
          text: 'The filter box searches by name. In **Linked** and **Everyone** it also searches email and organization.',
        },
      ],
    },
    {
      heading: 'Unlink someone',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'Choose **Linked** and find the person.', icon: 'link' },
            { text: 'Tap **Unlink** beside the organization, then confirm.' },
          ],
        },
        {
          type: 'p',
          text: 'They keep their account and stop managing that organization. The organization’s content stays.',
        },
      ],
    },
  ],
  related: ['organization-status', 'review-queue', 'activity'],
}

export default guide
