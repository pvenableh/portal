import type { H3Event } from 'h3'

/** Shared options for the cached read routes: five minutes fresh, stale answers served while one revalidates. */
export const readCache = {
  maxAge: 60 * 5,
  staleMaxAge: 60 * 60,
  swr: true,
  // Query strings only select among the shapes a route allows, so they belong in the key.
  getKey: (event: H3Event) => event.path,
} as const
