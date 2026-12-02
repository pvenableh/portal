import sanitizeHtml from 'sanitize-html'

/**
 * Rich text from /manage forms, cleaned before it reaches Directus. The forms send plain text with blank lines between
 * paragraphs, or a little HTML pasted in; either way only this allowlist survives: paragraphs, line breaks, bold,
 * italic, lists, h2/h3, quotes and links (http, https, mailto; opened in a new tab, nofollow). No scripts, styles,
 * classes, images or iframes.
 */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h2', 'h3', 'blockquote', 'a'],
  allowedAttributes: { a: ['href'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener nofollow' }),
    h1: 'h2',
  },
  allowedAttributesByTag: undefined,
} as sanitizeHtml.IOptions

// target and rel are added by the transform; let them through.
;(OPTIONS.allowedAttributes as Record<string, string[]>).a = ['href', 'target', 'rel']

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Plain text (no tags) becomes paragraphs; anything with tags is cleaned as HTML. Empty → null. */
export function cleanRichText(input: string | null | undefined): string | null {
  if (input == null) return null
  const text = input.trim()
  if (!text) return null
  const html = /<[a-z][\s\S]*>/i.test(text)
    ? text
    : text
        .split(/\n{2,}/)
        .map((p) => `<p>${escape(p.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('')
  const clean = sanitizeHtml(html, OPTIONS).trim()
  return clean && clean !== '<p></p>' ? clean : null
}

/** Stored HTML back to the text a form shows: paragraphs and breaks to newlines, other tags kept as typed. */
export function richTextForForm(html: string | null | undefined): string {
  if (!html) return ''
  const simple = !/<(?!\/?(p|br)\b)[a-z]/i.test(html)
  if (!simple) return html
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p>/gi, '\n\n')
    .replace(/<\/?p>/gi, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim()
}
