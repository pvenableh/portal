import type { Guide } from '../types'
import { nav } from '../nav'

// Editors read the unrestricted sections (what it does, what comes in, status); owners and staff also read how to
// connect, fix and remove (`audience: 'owner'`, docs/manage-guides-plan.md §4).
const guide: Guide = {
  slug: 'connect-calendar',
  title: 'Connect your calendar',
  summary: 'Bring events in from ChamberMaster or a calendar feed, and what to do when a connection needs attention.',
  audience: 'partner',
  topic: 'Your organization',
  minutes: 2,
  sections: [
    {
      heading: 'What a connection does',
      blocks: [
        {
          type: 'p',
          text: 'A connection brings upcoming events from a calendar you already keep. They wait for SO-TIER review before they go live.',
        },
        {
          type: 'p',
          text: 'Your organization’s owner and SO-TIER staff connect and change calendars. Editors see each connection’s status and last sync.',
        },
        {
          type: 'link',
          label: nav('/manage/partner/integrations'),
          to: '/manage/partner/:org/integrations',
          icon: 'plug',
        },
      ],
    },
    {
      heading: 'Connect a calendar',
      audience: 'owner',
      blocks: [
        {
          type: 'steps',
          steps: [
            {
              text: `Open **${nav('/manage/partner/integrations')}**.`,
              icon: 'plug',
              to: '/manage/partner/:org/integrations',
            },
            { text: 'Tap **Connect a calendar**, or **Connect** if you have one already.', icon: 'plus' },
            {
              text: 'For **ChamberMaster / GrowthZone**, enter the **Association ID** and **API key**.',
              icon: 'building-2',
            },
            {
              text: 'For **Calendar feed (iCal)**, paste the **Calendar address**: a public .ics link starting with https://.',
              icon: 'calendar-days',
            },
            { text: 'Tap **Test**.', icon: 'plug-zap' },
            { text: 'When the test works, tap **Save**.' },
          ],
        },
        {
          type: 'p',
          text: 'Events arrive at the next sync. To get them now, open the connection and tap **Sync now**.',
        },
      ],
    },
    {
      heading: 'What comes in',
      blocks: [
        {
          type: 'facts',
          facts: [
            { label: 'When', value: 'Every six hours.' },
            {
              label: 'Which events',
              value: 'Upcoming ones, up to 500. ChamberMaster: approved events. Feeds: repeats up to 180 days ahead.',
            },
            { label: 'Changed', value: 'Goes back to review, even if it was live.' },
            { label: 'Removed from your calendar', value: 'An upcoming event is withdrawn here.' },
            { label: 'Images', value: 'Not imported.' },
          ],
        },
        {
          type: 'note',
          tone: 'info',
          text: 'Imported events are read-only here. Edit them in your calendar, and the next sync brings the change in.',
        },
      ],
    },
    {
      heading: 'Needs attention',
      blocks: [
        {
          type: 'p',
          text: 'After three failed syncs in a row, a connection shows **Needs attention** and stops syncing on its own. Owners get an email.',
        },
      ],
    },
    {
      heading: 'Fix, pause or remove',
      audience: 'owner',
      blocks: [
        {
          type: 'steps',
          steps: [
            { text: 'Open the connection and read what went wrong.' },
            { text: 'For a new ChamberMaster key, tap **Replace key**, test it and save.', icon: 'key-round' },
            { text: 'Once it is fixed, tap **Sync now**.', icon: 'refresh-cw' },
            { text: 'To stop imports for a while, tap **Pause**. **Resume** starts them again.', icon: 'pause' },
            { text: 'To end it, tap **Remove this connection**, then **Remove**.', icon: 'trash-2' },
          ],
        },
        {
          type: 'note',
          tone: 'caution',
          text: 'Removing withdraws its events that aren’t live yet. Live ones stay as ordinary events you edit here. Your calendar doesn’t change.',
        },
      ],
    },
  ],
  related: ['organization-content', 'organization-page', 'returned-items'],
}

export default guide
