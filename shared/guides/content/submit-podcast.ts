import type { Guide } from '../types'
import { nav } from '../nav'

const guide: Guide = {
  slug: 'submit-podcast',
  title: 'Submit a podcast episode',
  summary: 'An episode with an MP3 up to 4 MB, or a YouTube or Spotify link.',
  audience: 'everyone',
  topic: 'Submitting',
  minutes: 1,
  sections: [
    {
      heading: 'Add an episode',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/new')}** and choose **Podcast episode**.`,
              icon: 'mic',
              to: '/manage/new/podcast',
            },
            { text: 'Enter the **Episode title**.' },
            { text: 'Under **MP3**, tap **Upload**. Or paste a **YouTube or Spotify link**.', icon: 'upload' },
            { text: 'Tap **Send for review**, or **Save draft** to finish later.' },
          ],
        },
        {
          type: 'note',
          tone: 'info',
          text: 'You can save a draft without audio. To send it for review, it needs an MP3 or a YouTube or Spotify link.',
        },
      ],
    },
    {
      heading: 'Audio and extras',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'MP3', value: 'Up to 4 MB. For a longer episode, use a YouTube or Spotify link.' },
            { label: 'Links', value: 'YouTube or Spotify only.' },
            { label: 'Cover image', value: 'JPEG, PNG or WebP, up to 8 MB. Square works best.' },
            { label: 'Also', value: '**Summary**, **First aired** and **Transcript**, all optional.' },
          ],
        },
      ],
    },
    {
      heading: 'For an organization',
      audience: 'partner',
      blocks: [
        {
          type: 'p',
          text: 'Set **Submitting for** to your organization before you save, so its other people can edit the episode.',
        },
      ],
    },
  ],
  related: ['photos-and-files', 'returned-items', 'organization-content'],
}

export default guide
