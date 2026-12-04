import type { Guide } from '../types'
import { nav, navShort } from '../nav'

const guide: Guide = {
  slug: 'organization-content',
  title: 'Your organization’s events and stories',
  summary:
    'Events, stories, opportunities and featured spots for your organization, and working on a colleague’s item.',
  audience: 'partner',
  topic: 'Your organization',
  minutes: 2,
  sections: [
    {
      heading: 'Add something',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/partner')}** under Organization. On a smaller screen it is called **${navShort('/manage/partner')}**.`,
              icon: 'building-2',
              to: '/manage/partner/:org',
            },
            { text: 'Stay on the **Content** tab.', icon: 'files' },
            {
              text: 'Tap **Event**, **Story**, **Podcast episode**, **Development opportunity** or **Featured spot**.',
              icon: 'plus',
            },
            { text: 'Check **Submitting for**, fill in the form, then tap **Send for review**.' },
          ],
        },
        {
          type: 'note',
          tone: 'info',
          text: 'Everything here goes through review. Only your organization’s profile, logo and services go live without it.',
        },
      ],
    },
    {
      heading: 'Stories and opportunities',
      blocks: [
        { type: 'p', text: 'These always belong to an organization.' },
        {
          type: 'facts',
          facts: [
            {
              label: 'Story',
              value:
                'Needs a **Headline**. Write it in **Story**, or tick **This story is published elsewhere (link to it)** and add the **Link to the article**.',
            },
            {
              label: 'Development opportunity',
              value:
                'Needs a **Title**. Add **Type**, **Size (acres)**, **Description**, **Incentives** and the address.',
            },
          ],
        },
      ],
    },
    {
      heading: 'Work on a colleague’s item',
      blocks: [
        {
          type: 'p',
          text: 'The **Content** tab lists your organization’s items, whoever sent them. Filter by kind or status, then open one to edit it. A returned item shows its note there too.',
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'Saving a change to a **Live** item takes it off the site until SO-TIER staff approve it again. Withdrawn items stay in the list: the **Withdrawn** chip shows them.',
        },
      ],
    },
    {
      heading: 'More than one organization',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: 'Tap your organization’s name, at the top of the side menu or of its page.',
              icon: 'chevrons-up-down',
            },
            { text: 'Choose another organization. Its page opens.' },
          ],
        },
      ],
    },
  ],
  related: ['organization-page', 'submit-event', 'featured-spot', 'returned-items', 'connect-calendar'],
}

export default guide
