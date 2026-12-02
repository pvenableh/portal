/** The site's public origin (APP_URL at build, NUXT_PUBLIC_APP_URL at runtime), without a trailing slash. */
export function siteUrl(): string {
  const url = String(useRuntimeConfig().public.appUrl || '').replace(/\/$/, '')
  return url && !url.includes('localhost') ? url : 'https://so-tier.com'
}
