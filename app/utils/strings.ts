export function truncateString(str: string | undefined, num: number): string | undefined {
  if (!str) return
  return str.length <= num ? str : str.slice(0, num) + '...'
}

/** Slugify for class names and urls: lower case, words joined with hyphens. */
export function slugify(str: string | undefined | null): string {
  if (!str) return ''
  return str
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-')
}

export function stripHTML(original: string | undefined | null): string | undefined {
  if (!original) return
  return original.replace(/(<([^>]+)>)/gi, '')
}

export function truncateHTML(html: string | undefined | null, num: number): string | undefined {
  if (!html) return
  return truncateString(stripHTML(html), num)
}
