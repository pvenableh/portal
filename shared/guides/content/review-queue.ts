import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'review-queue',
  title: 'The review queue',
  summary: 'Approve, return with a note, approve several at once, and take something off the site.',
  audience: 'staff',
  topic: 'Reviewing',
  minutes: 2,
  sections: [
    {
      heading: 'Find what is waiting',
      blocks: [
        {
          type: 'p',
          text: `**${nav('/manage/review')}** has two views. **Waiting** lists what people sent for review, oldest first. **Live** lists recent items people sent that are now on the site.`,
        },
        {
          type: 'p',
          text: 'Chips above the list narrow it by kind or organization when there is more than one, and by **Calendar** when anything waiting was imported.',
        },
        { type: 'link', label: 'Open the review queue', to: '/manage/review', icon: 'clipboard-check' },
      ],
    },
    {
      heading: 'Decide one item',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'Open an item. Read its fields and its **History**.' },
            {
              text: 'Tap **Approve** to publish it. It reads **Approve and next** while others are waiting.',
              icon: 'check',
            },
            { text: 'Or tap **Return** and fill in **What needs to change**.', icon: 'undo-2' },
            { text: 'Tap **Return**, or **Return and next**, to send your note.' },
          ],
        },
        {
          type: 'note',
          tone: 'info',
          text: 'A return needs a note. The item goes back to a draft, and the person who sent it reads your note.',
        },
      ],
    },
    {
      heading: 'Approve several at once',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'In **Waiting**, tap **Select**.' },
            { text: 'Tick the items, or tap **Select all** (it shows how many, up to 50).' },
            { text: 'Tap **Approve** with the count beside it.', icon: 'check-check' },
            { text: 'Check the summary, then confirm. The items go live at once.', icon: 'check-check' },
          ],
        },
        {
          type: 'facts',
          facts: [
            { label: 'At most', value: '50 items at a time.' },
            { label: 'Filters', value: 'Changing a filter unticks anything it hides.' },
            {
              label: 'Failures',
              value: 'Items that could not be approved stay ticked, each with the reason. The rest are live.',
            },
            { label: 'Returns', value: 'One item at a time, because each needs its own note.' },
            { label: 'Hourly limit', value: '300 review decisions per person. Each item in a batch counts.' },
          ],
        },
      ],
    },
    {
      heading: 'Take something off the site',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'Choose **Live**, then open the item.', icon: 'globe' },
            { text: 'Tap **Take off the site**.', icon: 'eye-off' },
            { text: 'Add a note if you want, then tap **Take off the site** again.' },
          ],
        },
        {
          type: 'p',
          text: 'It goes back to a draft. **Live** shows up to 50 of each kind, so an older item may not be listed.',
        },
      ],
    },
    {
      heading: 'If someone got there first',
      blocks: [
        {
          type: 'p',
          text: 'When another person has already changed an item, you see a message and nothing happens. Go back to the queue and reload it.',
        },
      ],
    },
  ],
  related: ['review-imported', 'people', 'activity'],
}

export default guide
