// Hand-written for the Foundation session: the collections and fields the portal reads from the shared Directus.
// TODO: replace with `pnpm generate:types` output (needs a schema-reading DIRECTUS_TOKEN, scripts only) once someone
// can run it. The generator overwrites this whole file; keep import sites on `Schema` and the collection row types.
// Not in shared/types on purpose: Nuxt auto-imports that folder and names like Event would shadow the DOM globals.

export interface Page {
  id: number
  status: string
  url: string | null
  title_word: string | null
  caption: string | null
  background_image: string | null
}

export interface News {
  id: number
  status: string
  title: string
  url: string | null
  article: string | null
  link: string | null
  external_article: boolean
  date_published: string | null
  image: string | null
}

export interface Partner {
  id: number
  status: string
  sort: number | null
  partner: string
  slug: string | null
  description: string | null
  category: string[] | null
  address: string | null
  address_two: string | null
  city: string | null
  state: string | null
  zip: string | null
  phone: string | null
  email: string | null
  website: string | null
  logo: string | null
  service_one: PartnerCategory | string | null
  service_two: PartnerCategory | string | null
  service_three: PartnerCategory | string | null
  service_four: PartnerCategory | string | null
}

export interface PartnerCategory {
  id?: number
  name: string
}

export interface Industry {
  id: number
  status: string
  sort: number | null
  name: string
  short_name: string | null
  color: string | null
  description: string | null
  statistics: IndustryStatistic[]
}

export interface IndustryStatistic {
  title: string | null
  number: string | number | null
  description: string | null
  year: string | number | null
  county: { county: string } | null
}

export interface County {
  id: number
  county: string
}

export interface Point {
  type: 'Point'
  coordinates: [number, number]
}

export interface Project {
  id: number
  status: string
  sort: number | null
  name: string
  description: string | null
  category: string | null
  link: string | null
  sponsor: string | null
  investor: string | null
  year_awarded: string | null
  total_amount_awarded: string | null
  jobs_created: string | null
  business_served: string | null
  workforce_served: string | null
  image: string | null
  contain_image: boolean
  location: Point | null
  counties: { counties_id: { county: string } | null }[]
}

export interface DevelopmentOpportunity {
  id: string
  status: string
  sort: number | null
  url: string
  title: string
  type: string | null
  description: string | null
  attributes: string | null
  incentives: string | null
  about_market: string | null
  about_sponsor: string | null
  impact: string | null
  current_status: string | null
  land_status: string | null
  sponsor: string | null
  equity: number | null
  size: number | null
  address: string | null
  address_two: string | null
  city: string | null
  state: string | null
  zip: string | null
  location: string | null
  images: { directus_files_id: string | null }[]
  counties: { counties_id: { county: string } | null }[]
  partners: { partners_id: { partner: string; email: string | null; phone: string | null } | null }[]
}

export interface PortalEvent {
  id: number
  status: string
  sort: number | null
  title: string
  date: string
  time: string | null
  start: string | null
  end: string | null
  description: string | null
  link: string | null
  link_title: string | null
  registration_url: string | null
  admission: string | null
  location: string | null
  partner: Pick<Partner, 'id' | 'partner' | 'website'> | null
}

export interface Asset {
  id: number
  status: string
  name: string
  url: string | null
  category: string
  address: string | null
  address_two: string | null
  city: string | null
  state: string | null
  zip: string | null
  website: string | null
  image: string | null
  location: Point | null
}

export interface Schema {
  pages: Page[]
  news: News[]
  partners: Partner[]
  partner_categories: PartnerCategory[]
  industries: Industry[]
  projects: Project[]
  development_opportunities: DevelopmentOpportunity[]
  events: PortalEvent[]
  assets: Asset[]
  counties: County[]
}
