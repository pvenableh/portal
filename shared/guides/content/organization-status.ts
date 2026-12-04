import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'organization-status',
  title: 'Organization status',
  summary: 'Publish, unpublish or archive an organization.',
  audience: 'admin',
  topic: 'People and activity',
  minutes: 1,
  sections: [
    {
      heading: 'Change the status',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/people')}** and choose **Organizations**.`,
              icon: 'building-2',
              to: '/manage/people',
            },
            { text: 'Tap **Status** beside the organization.', icon: 'toggle-right' },
            { text: 'Choose **Publish**, **Unpublish** or **Archive**. The menu leaves out the status it has now.' },
          ],
        },
        { type: 'p', text: 'The same **Status** menu is at the top of the organization’s page in Manage.' },
      ],
    },
    {
      heading: 'What each choice does',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'Publish', value: 'Lists the organization on Partners and in search.' },
            { label: 'Unpublish', value: 'Puts it back to draft, hidden from the site.' },
            { label: 'Archive', value: 'Hides it and sets it aside.' },
            { label: 'Move to draft', value: 'Takes it out of the archive. It stays hidden.' },
          ],
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'Taking a live organization off the site removes its page and search listing, so you are asked to confirm.',
        },
        {
          type: 'p',
          text: 'The public site can take a few minutes to catch up. Each change shows in Activity.',
        },
        {
          type: 'p',
          text: 'In the menu and the list, an archived organization is labeled **Withdrawn**. Find it with the **Archived** filter.',
        },
      ],
    },
  ],
  related: ['people', 'activity'],
}

export default guide
