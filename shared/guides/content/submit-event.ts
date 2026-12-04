import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'submit-event',
  title: 'Submit an event',
  summary: 'The event form field by field, saving a draft or sending it, and what happens next.',
  audience: 'everyone',
  topic: 'Submitting',
  minutes: 2,
  sections: [
    {
      heading: 'Start the form',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/new')}**, or tap **New** on the overview.`,
              icon: 'square-pen',
              to: '/manage/new',
            },
            { text: 'Choose **Event**.', icon: 'calendar', to: '/manage/new/event' },
          ],
        },
      ],
    },
    {
      heading: 'Submitting for',
      audience: 'partner',
      blocks: [
        {
          type: 'p',
          text: 'Check **Submitting for** before you save. Choose your organization to let its other people edit the event, or **Just me** to keep it yours. You can’t change this in the form later.',
        },
      ],
    },
    {
      heading: 'Fill it in',
      blocks: [
        { type: 'p', text: '**Event name** and **Date** are needed, even for a draft. Everything else is optional.' },
        {
          type: 'facts',
          facts: [
            { label: 'When and where', value: '**Date**, **Start time** and **Where** (venue and street address).' },
            {
              label: 'What it is',
              value: '**About the event**, **Kind of event** (**Business** or **Things to do**) and **Admission**.',
            },
            { label: 'Links', value: '**Registration link**, **More information link** and its **Link text**.' },
            { label: 'Contact', value: '**Contact name** and **Contact email**.' },
            { label: 'Image', value: 'JPEG, PNG or WebP, up to 8 MB. Landscape works best.' },
          ],
        },
        {
          type: 'p',
          text: 'Links start with https://. In **About the event**, leave a blank line between paragraphs.',
        },
      ],
    },
    {
      heading: 'Save or send',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'Tap **Save draft** to keep it and finish later.' },
            { text: 'Tap **Send for review** when it is ready.' },
          ],
        },
        {
          type: 'p',
          text: 'SO-TIER staff read it, then publish it or send it back with a note. Check the date, time and place before you send it.',
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'If you change an event that is **Live**, saving takes it off the site until staff approve it again.',
        },
      ],
    },
  ],
  related: ['photos-and-files', 'returned-items', 'organization-content', 'connect-calendar'],
}

export default guide
