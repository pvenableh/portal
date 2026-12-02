// The public routes the smoke tests visit. Detail pages are found from the list pages, so the tests don't hard-code
// content that staff can change.
export const PUBLIC_ROUTES = [
  { path: '/', name: 'home', heading: /help you explore/i },
  { path: '/search', name: 'search' },
  { path: '/partners', name: 'partners' },
  { path: '/discover-southern-tier', name: 'discover' },
  { path: '/industries', name: 'industries' },
  { path: '/public-investments', name: 'public investments' },
  { path: '/development-opportunities', name: 'development opportunities' },
  { path: '/events', name: 'events' },
  { path: '/news-stories', name: 'news' },
  { path: '/rebuilding-so-tier', name: 'rebuilding so-tier' },
  { path: '/rebuilding-so-tier/podcast', name: 'podcast list' },
  { path: '/login', name: 'sign in' },
  { path: '/auth/register', name: 'register' },
  { path: '/auth/forgot-password', name: 'forgot password' },
  { path: '/styleguide', name: 'styleguide' },
] as const
