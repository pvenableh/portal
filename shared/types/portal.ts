import type { Asset, Project } from '../directus/schema'

/** A category's legend colour on a map. */
export interface MapColor {
  color: string
  category: string
}

/** What the map components need from a row: a place, and a category to colour it by. */
export type MapItem = (Project | Asset) & { location: NonNullable<Project['location']> }

/** A row of the industries statistics table: one number per county, keyed by county name. */
export type StatisticsRow = {
  industry: { name: string; color: string | null; description: string | null }
  total: number
  highestCounty?: string
} & Record<string, any>
