import { readUsers } from '@directus/sdk'
import type { IntegrationFailure } from './sync'

// "Three failures in a row set status: error and email the owner" (docs/manage-upgrade-plan.md §8, "Sync"). The sync
// calls this once, when a connection turns to `error`. It emails the organization's active owners (partner_members
// role `owner`, status `active`) through the same mailer as the partner invite (st8-auth's sendEmail, SendGrid; a
// logged no-op without a key). The email says which connection, why in words, and links to its page. Never a feed
// address, a key or a config value. Never throws.
//
// The mailer and the email shell are loaded when needed, so the tests (which give the sync their own `notify`) never
// load the layer.

type Loose = any

export interface FailureEmail {
  subject: string
  preheader: string
  heading: string
  paragraphs: string[]
  cta: { label: string; url: string }
  footnote: string
}

/** The email's words. Pure, so tests reach it. */
export function failureEmail(input: {
  partnerName: string
  title: string
  message: string
  url: string
  appName: string
}): FailureEmail {
  const { partnerName, title, message, url, appName } = input
  return {
    subject: `${title} stopped syncing on ${appName}`,
    preheader: `${partnerName}’s events from ${title} aren’t being imported.`,
    heading: `${title} stopped syncing`,
    paragraphs: [
      'Hi there,',
      `${partnerName}’s connection “${title}” failed three times in a row, so ${appName} stopped importing its events.`,
      `The last error: ${message}`,
      'Open the connection, fix what the error says (a new key, a changed calendar address), then press Sync now. Events already imported stay as they are.',
    ],
    cta: { label: 'Open the connection', url },
    footnote: `You get this because you own ${partnerName} on ${appName}. Only one email is sent until the connection works again.`,
  }
}

async function ownerEmails(partner: number): Promise<string[]> {
  const links = await serverRows<{ user: string | null }>('partner_members', {
    fields: ['user'],
    filter: { partner: { _eq: partner }, role: { _eq: 'owner' }, status: { _eq: 'active' } },
    limit: 50,
  })
  const ids = [...new Set(links.map((l) => l.user).filter((u): u is string => typeof u === 'string' && !!u))]
  if (!ids.length) return []
  const users = (await getDirectus().request(
    readUsers({ fields: ['email', 'status'], filter: { id: { _in: ids } }, limit: ids.length } as Loose) as Loose,
  )) as { email: string | null; status: string | null }[]
  return [
    ...new Set(
      users
        .filter((u) => u.status === 'active' && typeof u.email === 'string' && u.email.includes('@'))
        .map((u) => u.email!),
    ),
  ]
}

export async function emailOwnersAboutFailure({ row, message }: IntegrationFailure): Promise<void> {
  try {
    const [to, partners] = await Promise.all([
      ownerEmails(row.partner),
      serverRows<{ partner: string }>('partners', {
        fields: ['partner'],
        filter: { id: { _eq: row.partner } },
        limit: 1,
      }),
    ])
    if (!to.length) {
      console.warn(`[integrations] ${row.id} stopped syncing; partner ${row.partner} has no owner to email`)
      return
    }
    const { appUrl, appName } = useSt8Auth()
    const words = failureEmail({
      partnerName: partners[0]?.partner ?? 'Your organization',
      title: row.label || (await import('./providers')).integrationProvider(row.provider)?.name || 'A connection',
      message,
      url: `${appUrl}/manage/partner/${row.partner}/integrations`,
      appName,
    })
    const { renderEmail } = await import('@hue-studios/st8-layers/st8-auth/server/utils/emails/shell')
    const mail = renderEmail({
      preheader: words.preheader,
      heading: words.heading,
      paragraphs: words.paragraphs,
      cta: words.cta,
      footnote: words.footnote,
    })
    // One email per owner: owners of one organization don't see each other's addresses.
    let sent = 0
    for (const address of to) {
      const result = await sendEmail({
        to: address,
        subject: words.subject,
        html: mail.html,
        text: mail.text,
        emailName: 'integration-failed',
      })
      if (result.sent) sent++
    }
    console.info(`[integrations] ${row.id} stopped syncing; told ${sent} of ${to.length} owner(s)`)
  } catch (err) {
    console.warn(`[integrations] owners of partner ${row.partner} not told about ${row.id}:`, (err as Error)?.name)
  }
}
