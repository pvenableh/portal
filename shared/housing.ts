/** The Housing callout's content, read from the ST8 website's housing page (see server/api/housing-callout.get.ts). */
export interface HousingCallout {
  title: string
  text: string
  /** Null: a plain navy panel. */
  imageUrl: string | null
  /** The housing program page on the ST8 website. */
  href: string
}
