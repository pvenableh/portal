// How each /manage form looks: field order, labels, input types and hints. The rules (required, limits, formats) live
// in shared/utils/manage.ts and run on both sides; this file is presentation only.
import { PROMOTION_LIMITS, type ManageKind } from '#shared/utils/manage'

export type ManageFieldType =
  | 'text'
  | 'textarea'
  | 'rich'
  | 'date'
  | 'time'
  | 'url'
  | 'email'
  | 'tel'
  | 'number'
  | 'select'
  | 'industry'
  | 'checkbox'
  | 'image'
  | 'audio'

export type MediaUse = 'events' | 'news' | 'logos' | 'opportunities' | 'podcasts' | 'promotions'

export interface ManageFieldDef {
  name: string
  label: string
  type: ManageFieldType
  hint?: string
  placeholder?: string
  options?: { value: string; label: string }[]
  /** Shown with a required marker (the validators decide). */
  required?: boolean
  /** Spans both columns on wide screens. */
  wide?: boolean
  /** Upload folder for image and audio fields. */
  use?: MediaUse
}

const RICH_HINT = 'Leave a blank line between paragraphs.'

export const KIND_FORM: Record<ManageKind, ManageFieldDef[]> = {
  event: [
    { name: 'title', label: 'Event name', type: 'text', required: true, wide: true },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'time', label: 'Start time', type: 'time' },
    { name: 'location', label: 'Where', type: 'text', placeholder: 'Venue and street address', wide: true },
    { name: 'description', label: 'About the event', type: 'rich', hint: RICH_HINT, wide: true },
    {
      name: 'category',
      label: 'Kind of event',
      type: 'select',
      options: [
        { value: 'business', label: 'Business' },
        { value: 'fun', label: 'Things to do' },
      ],
    },
    { name: 'admission', label: 'Admission', type: 'text', placeholder: 'Free, $10…' },
    { name: 'registration_url', label: 'Registration link', type: 'url', placeholder: 'https://' },
    { name: 'link', label: 'More information link', type: 'url', placeholder: 'https://' },
    { name: 'link_title', label: 'Link text', type: 'text', placeholder: 'Event details' },
    { name: 'contact', label: 'Contact name', type: 'text' },
    { name: 'contact_email', label: 'Contact email', type: 'email' },
    {
      name: 'image',
      label: 'Image',
      type: 'image',
      use: 'events',
      hint: 'JPEG, PNG or WebP, up to 8 MB. Landscape works best.',
      wide: true,
    },
  ],
  business: [
    { name: 'company', label: 'Business name', type: 'text', required: true, wide: true },
    { name: 'description', label: 'What the business does', type: 'rich', hint: RICH_HINT, wide: true },
    { name: 'website', label: 'Website', type: 'url', placeholder: 'https://' },
    { name: 'industry', label: 'Industry', type: 'industry' },
    { name: 'employees', label: 'Employees', type: 'text', placeholder: '1–10' },
    { name: 'address', label: 'Street address', type: 'text', wide: true },
    { name: 'address_two', label: 'Address line 2', type: 'text', wide: true },
    { name: 'city', label: 'City', type: 'text' },
    { name: 'state', label: 'State', type: 'text', placeholder: 'NY' },
    { name: 'zip', label: 'ZIP', type: 'text' },
    { name: 'logo', label: 'Logo', type: 'image', use: 'logos', hint: 'JPEG, PNG or WebP, up to 8 MB.', wide: true },
  ],
  podcast: [
    { name: 'title', label: 'Episode title', type: 'text', required: true, wide: true },
    { name: 'summary', label: 'Summary', type: 'rich', hint: RICH_HINT, wide: true },
    {
      name: 'audio',
      label: 'MP3',
      type: 'audio',
      use: 'podcasts',
      hint: 'Up to 4 MB. Longer episodes: use a YouTube or Spotify link instead.',
      wide: true,
    },
    {
      name: 'embed_url',
      label: 'YouTube or Spotify link',
      type: 'url',
      placeholder: 'https://open.spotify.com/episode/…',
      wide: true,
    },
    { name: 'published_on', label: 'First aired', type: 'date' },
    { name: 'image', label: 'Cover image', type: 'image', use: 'podcasts', hint: 'Square works best.' },
    {
      name: 'transcript',
      label: 'Transcript',
      type: 'rich',
      hint: 'Paste the transcript. Leave a blank line between paragraphs.',
      wide: true,
    },
  ],
  promotion: [
    {
      name: 'title',
      label: 'Headline',
      type: 'text',
      hint: `Up to ${PROMOTION_LIMITS.title} characters.`,
      required: true,
      wide: true,
    },
    {
      name: 'blurb',
      label: 'Short description',
      type: 'textarea',
      hint: `One or two sentences, up to ${PROMOTION_LIMITS.blurb} characters.`,
      wide: true,
    },
    {
      name: 'kind',
      label: 'Who it’s for',
      type: 'select',
      options: [
        { value: 'chamber', label: 'Chamber of commerce' },
        { value: 'small_business', label: 'Small business' },
        { value: 'media_partner', label: 'Media partner' },
        { value: 'other', label: 'Other' },
      ],
    },
    {
      name: 'placement',
      label: 'Where on Discover',
      type: 'select',
      options: [
        { value: 'discover_featured', label: 'Featured' },
        { value: 'discover_spotlight', label: 'Spotlight' },
      ],
    },
    { name: 'link_url', label: 'Link', type: 'url', placeholder: 'https://' },
    {
      name: 'link_label',
      label: 'Button text',
      type: 'text',
      placeholder: 'Learn more',
      hint: `Up to ${PROMOTION_LIMITS.linkLabel} characters.`,
    },
    { name: 'starts_on', label: 'Show from', type: 'date' },
    { name: 'ends_on', label: 'Show until', type: 'date' },
    { name: 'image', label: 'Image', type: 'image', use: 'promotions', wide: true },
  ],
  story: [
    { name: 'title', label: 'Headline', type: 'text', required: true, wide: true },
    { name: 'external_article', label: 'This story is published elsewhere (link to it)', type: 'checkbox', wide: true },
    { name: 'link', label: 'Link to the article', type: 'url', placeholder: 'https://', wide: true },
    { name: 'article', label: 'Story', type: 'rich', hint: RICH_HINT, wide: true },
    { name: 'date_published', label: 'Date', type: 'date' },
    { name: 'image', label: 'Image', type: 'image', use: 'news' },
  ],
  opportunity: [
    { name: 'title', label: 'Title', type: 'text', required: true, wide: true },
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      options: [
        { value: 'Property for Sale', label: 'Property for sale' },
        { value: 'Business', label: 'Business' },
        { value: 'Real Estate Development', label: 'Real estate development' },
      ],
    },
    { name: 'size', label: 'Size (acres)', type: 'number' },
    { name: 'description', label: 'Description', type: 'rich', hint: RICH_HINT, wide: true },
    { name: 'incentives', label: 'Incentives', type: 'rich', wide: true },
    { name: 'address', label: 'Street address', type: 'text', wide: true },
    { name: 'city', label: 'City', type: 'text' },
    { name: 'state', label: 'State', type: 'text' },
    { name: 'zip', label: 'ZIP', type: 'text' },
    { name: 'sponsor', label: 'Sponsor', type: 'text' },
    { name: 'url', label: 'More information link', type: 'url', placeholder: 'https://', wide: true },
  ],
}

/** An empty form for a kind. */
export function blankValues(kind: ManageKind): Record<string, unknown> {
  return Object.fromEntries(KIND_FORM[kind].map((f) => [f.name, f.type === 'checkbox' ? false : null]))
}

/** Form strings → the types the validators expect ('' → null, numbers parsed). */
export function formPayload(kind: ManageKind, values: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const f of KIND_FORM[kind]) {
    let v = values[f.name]
    if (typeof v === 'string') v = v.trim() === '' ? null : v
    if ((f.type === 'number' || f.type === 'industry') && v != null) v = Number(v)
    if (f.type === 'time' && typeof v === 'string') v = v.slice(0, 5)
    if (f.type === 'checkbox') v = !!v
    out[f.name] = v ?? null
  }
  return out
}
