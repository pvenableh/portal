/**
 * URL of a Directus file. `key` is one of the CMS's saved transformation presets ('small', 'medium', 'large').
 * The browser only ever loads images from here; it never calls the Directus API.
 */
export function useAssetUrl() {
  const base = useRuntimeConfig().public.directusUrl
  return (id: string | null | undefined, key?: string) => (id ? `${base}/assets/${id}${key ? `?key=${key}` : ''}` : '')
}
