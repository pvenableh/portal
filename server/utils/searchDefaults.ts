/**
 * Built-in search content, used while staff have not filled in the Directus fields (`partner_categories.need` and
 * `search_phrases`, `partners.search_phrases`, `journeys`). Whatever staff write is searched in addition to these, never
 * instead of them being allowed to hide a row: a service with its own `need` line shows that line, and the built-ins
 * only add phrases. Plain data, no Nitro, so tests import it.
 */
import type { SearchPrompt } from '#shared/search'

/** Extra phrases per service, keyed by the lower-cased service name. */
export const SERVICE_DEFAULTS: Record<string, { need: string; phrases: string[] }> = {
  'site selection': {
    need: 'I need help finding a site for my business',
    phrases: [
      'find a location for my business',
      'relocate my company to the southern tier',
      'move my business here',
      'expand into a new building',
      'commercial real estate',
      'land and buildings for sale',
      'where should I put my plant',
    ],
  },
  'incentives & capital': {
    need: 'I want to know what incentives and funding are available',
    phrases: [
      'grants and loans',
      'tax credits',
      'financing for my business',
      'how do I pay for an expansion',
      'economic development incentives',
      'access to capital',
      'funding',
    ],
  },
  'start-up help': {
    need: 'I want to start a business',
    phrases: [
      'start a business',
      'launch a startup',
      'new company',
      'I have a business idea',
      'startup support',
      'incubator',
    ],
  },
  'advice & business planning': {
    need: 'I need advice on planning or growing my business',
    phrases: ['write a business plan', 'grow my business', 'business coaching', 'small business advice', 'mentor'],
  },
  'talent connection / workforce': {
    need: 'I need to hire or train workers',
    phrases: [
      'hire employees',
      'find workers',
      'job training',
      'workforce development',
      'recruit talent',
      'internships',
    ],
  },
  'manufacturing help': {
    need: 'I run a factory and need manufacturing support',
    phrases: ['manufacturer support', 'improve my production', 'advanced manufacturing', 'plant', 'supply chain'],
  },
  commercializing: {
    need: 'I want to take my invention to market',
    phrases: ['commercialize technology', 'bring a product to market', 'patent', 'prototype', 'technology transfer'],
  },
  'research & development': {
    need: 'I need research partners for a new product',
    phrases: ['R&D', 'university research', 'innovation', 'lab space', 'testing facilities'],
  },
  networking: {
    need: 'I want to meet other business owners',
    phrases: ['business networking events', 'connect with other companies', 'chamber of commerce', 'meet people'],
  },
  'entrepreneurial support from others': {
    need: 'I want support from other entrepreneurs',
    phrases: ['peer support', 'entrepreneur community', 'founder groups', 'coworking'],
  },
  'a learning network': {
    need: 'I want to learn from other businesses and experts',
    phrases: ['workshops', 'training courses', 'business education', 'learn new skills'],
  },
  statistics: {
    need: 'I need data about the region',
    phrases: ['regional data', 'population numbers', 'economic statistics', 'demographics', 'labor market numbers'],
  },
  'visiting the community': {
    need: 'I want to visit or tour the Southern Tier',
    phrases: ['tourism', 'things to do', 'plan a visit', 'attractions', 'weekend trip', 'visitor information'],
  },
  'non-profit & community support': {
    need: 'I run a non-profit and need support',
    phrases: ['nonprofit help', 'community organizations', 'grants for non-profits', 'volunteer'],
  },
}

/** Phrases for the pages of the site that are not Directus rows. */
export const STATIC_PAGES: { title: string; url: string; summary: string; need: string; phrases: string[] }[] = [
  {
    title: 'Discover the Southern Tier',
    url: '/discover-southern-tier',
    summary: 'The region on a map: attractions, parks, museums, colleges, airports and more.',
    need: 'I want to explore the region',
    phrases: [
      'discover the region',
      'map of the southern tier',
      'things to see',
      'what is here',
      'regional assets',
      'live and work here',
    ],
  },
  {
    title: 'Industries',
    url: '/industries',
    summary: 'The industries that drive the region, with employment figures by county.',
    need: 'I want to know which industries are here',
    phrases: ['industry data', 'largest employers', 'jobs by county', 'key sectors', 'workforce statistics'],
  },
  {
    title: 'Partners',
    url: '/partners',
    summary: 'The economic development partners across the eight counties.',
    need: 'I need to find the right organization to help me',
    phrases: ['who can help me', 'economic developers', 'chambers of commerce', 'find a partner', 'contact someone'],
  },
  {
    title: 'Public investments',
    url: '/public-investments',
    summary: 'Public funding awarded to projects in the region, on a map.',
    need: 'I want to see how public money is being invested',
    phrases: ['funded projects', 'ARC and EDA grants', 'infrastructure projects', 'awards', 'grants awarded'],
  },
  {
    title: 'Development opportunities',
    url: '/development-opportunities',
    summary: 'Properties and projects looking for investors, tenants and buyers.',
    need: 'I am looking for property or a project to invest in',
    phrases: [
      'properties for sale',
      'real estate opportunities',
      'sites for development',
      'invest in the southern tier',
      'shovel ready',
    ],
  },
  {
    title: 'Events',
    url: '/events',
    summary: 'Business and community events across the region.',
    need: 'I want to find events to attend',
    phrases: ['whats happening', 'calendar', 'upcoming events', 'business events', 'things to do this month'],
  },
  {
    title: 'News and stories',
    url: '/news-stories',
    summary: 'News about the region and the people and companies in it.',
    need: 'I want the latest news about the region',
    phrases: ['press', 'articles', 'success stories', 'regional news', 'announcements'],
  },
]

/** Example questions shown until staff have written `journeys` and `need` lines. */
export const BUILTIN_PROMPTS: SearchPrompt[] = [
  { text: 'I need help finding a site for my business', url: '/partners?need=site-selection', kind: 'builtin' },
  { text: 'What incentives are available for my company?', url: '/partners?need=incentives-capital', kind: 'builtin' },
  { text: 'I want to relocate my business to the Southern Tier', url: '/development-opportunities', kind: 'builtin' },
  { text: 'How do I start a business here?', url: '/partners?need=start-up-help', kind: 'builtin' },
  { text: 'Where can I hire and train workers?', url: '/partners?need=talent-connection-workforce', kind: 'builtin' },
  { text: 'What is there to do in the region?', url: '/discover-southern-tier', kind: 'builtin' },
]
