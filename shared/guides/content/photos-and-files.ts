import type { Guide } from '../types'

const guide: Guide = {
  slug: 'photos-and-files',
  title: 'Photos and files',
  summary: 'What you can upload, how big, what happens to an image, and who can see it.',
  audience: 'everyone',
  topic: 'Submitting',
  minutes: 1,
  sections: [
    {
      heading: 'What you can upload',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'Images', value: 'JPEG, PNG or WebP, up to 8 MB.' },
            { label: 'Audio', value: 'MP3 only, up to 4 MB, for podcast episodes.' },
          ],
        },
        {
          type: 'p',
          text: 'Events, listings, episodes, featured spots, stories and organization logos can have an image. Development opportunities have none.',
        },
      ],
    },
    {
      heading: 'Add or change a file',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'In the form, tap **Upload** and choose a file.', icon: 'upload' },
            { text: 'To swap it, tap **Replace**. To take it off the item, tap **Remove**.' },
            { text: 'Save the form. A file is attached only once you save.' },
          ],
        },
        { type: 'p', text: 'Save within a day of uploading, or you need to upload the file again.' },
      ],
    },
    {
      heading: 'What happens to an image',
      blocks: [
        {
          type: 'p',
          text: 'It is turned the right way up, made at most 2000 pixels on its longest side and saved as WebP. Hidden details, such as where a photo was taken, are removed.',
        },
      ],
    },
    {
      heading: 'Uploads are public',
      blocks: [
        {
          type: 'note',
          tone: 'caution',
          text: 'Anyone with a file’s address can open it, even on a draft. **Remove** doesn’t delete the file. Upload only what you are happy to share.',
        },
      ],
    },
  ],
  related: ['submit-event', 'submit-podcast', 'your-profile'],
}

export default guide
