<script setup lang="ts">
// Hidden kit page (not in the navigation, noindex): every token, material and App* wrapper, each shown in light and dark
// side by side (a `.dark` wrapper re-themes its subtree because the tokens hang off that class).
import type { ManageKind, ReviewAction } from '#shared/utils/manage'
import type { PageDirection } from '~/utils/pageSlide'
import type { ManageListItem, ReviewBatchResult, ReviewQueueItem } from '#shared/types/manage'
import type {
  IntegrationProviderInfo,
  ManageIntegration,
  ManageIntegrationList,
} from '#shared/types/integrations'

useSeoMeta({ title: 'Styleguide', robots: 'noindex, nofollow' })

const brand = [
  ['navy', 'bg-brand-navy'],
  ['aqua', 'bg-brand-aqua'],
  ['cyan', 'bg-brand-cyan'],
  ['purple', 'bg-brand-purple'],
  ['pink', 'bg-brand-pink'],
  ['red', 'bg-brand-red'],
  ['yellow', 'bg-brand-yellow'],
  ['green', 'bg-brand-green'],
  ['orange', 'bg-brand-orange'],
  ['grey', 'bg-brand-grey'],
]
const surfaces = [
  ['surface', 'bg-surface'],
  ['surface-raised', 'bg-surface-raised'],
  ['surface-sunken', 'bg-surface-sunken'],
  ['glass', 'bg-glass'],
  ['glass-strong', 'bg-glass-strong'],
  ['ink', 'bg-ink'],
  ['ink-muted', 'bg-ink-muted'],
]
const themes = [
  { key: 'light', cls: 'light' },
  { key: 'dark', cls: 'dark' },
]

const view = ref('map')
const counties = ['Broome', 'Chenango', 'Cortland', 'Delaware', 'Otsego', 'Schoharie', 'Tioga', 'Tompkins'].map(
  (value) => ({ value }),
)
const demo = reactive({
  over: '',
  inputEmpty: '',
  input: 'Southern Tier 8',
  inputBad: 'name@',
  searchEmpty: '',
  search: 'site selection',
  amount: 'twelve',
  date: '2026-12-03',
  selectEmpty: '',
  select: 'Broome',
  textEmpty: '',
  text: 'Leave a blank line between paragraphs.\n\nLike this.',
  checkOff: false,
  checkOn: true,
  checkBad: false,
  switchOff: false,
  switchOn: true,
  switchBad: false,
})
// Manage shell: ManageNav and ManageTitle with mock people (no request, nothing signed in).
const orgs = [
  { id: 1, name: 'Broome County Chamber of Commerce', role: 'owner' as const, logo: null },
  { id: 2, name: 'Tioga Arts Council', role: 'editor' as const, logo: null },
]
const personas = [
  { key: 'member', label: 'Member', items: manageNav({}), partners: [], current: '/manage', badges: {} },
  {
    key: 'contributor',
    label: 'Contributor, two organizations',
    items: manageNav({ org: 1 }),
    partners: orgs,
    current: '/manage/partner/1',
    badges: {},
  },
  {
    key: 'admin',
    label: 'Admin',
    items: manageNav({ staff: true, admin: true, org: 1 }),
    partners: orgs.slice(0, 1),
    current: '/manage/review',
    badges: { review: 4 },
  },
]
// Manage frame demo: ManageFrame with mock entries and mock pages, and the same transitions and frame CSS as /manage
// (utils/pageSlide.ts). The current mock page is in ?frame=, so the browser's back and forward step through it; a click
// goes the way a real link would (pageLinkDirection), history by its direction.
// Shown once, after the two themes, in the site's own theme (the header's toggle): one frame, as on /manage.
const sgRoute = useRoute()
const sgRouter = useRouter()
const frameItems = manageNav({ staff: true, admin: true, org: 1 })
const framePath = computed(() => {
  const q = sgRoute.query.frame
  return typeof q === 'string' && q.startsWith('/manage') ? q : '/manage'
})
const frameItem = computed(
  () => [...frameItems].reverse().find((i) => isManageActive(i.to, framePath.value)) ?? frameItems[0]!,
)
// The mock pages' heights exercise the column's height hold: Overview is shorter than the window, Review several screens
// tall, Submit (/manage/new) renders short and grows after a delay (a page waiting on its data), the rest in between.
// Rows sit in a grouped list, which runs to the screen's edges on phones as real lists do. ?solo=1 shows the frame alone,
// at the top of the page with /manage's own padding and the footer right after it, as on /manage (?fade=1 cross-fades).
const frameSolo = computed(() => sgRoute.query.solo === '1')
const FRAME_GROWS = '/manage/new'
const frameGrown = ref<string | null>(null)
let frameGrowTimer: ReturnType<typeof setTimeout> | undefined
function frameGrowLater(path: string) {
  clearTimeout(frameGrowTimer)
  if (path === FRAME_GROWS) frameGrowTimer = setTimeout(() => (frameGrown.value = path), 1200)
}
const frameRows = computed(() => {
  const path = framePath.value
  if (path === '/manage') return 1
  if (path === '/manage/review') return 24
  if (path === FRAME_GROWS) return frameGrown.value === path ? 16 : 1
  return 3 + ((manageRank(path) ?? 0) % 4) * 3
})
const frameReduced = useMediaQuery('(prefers-reduced-motion: reduce)')
const frameFade = ref(sgRoute.query.fade === '1')
const frameTransition = computed(() => (frameReduced.value || frameFade.value ? PAGE_FADE : PAGE_SLIDE))
let framePending: PageDirection | null = null
let framePosition = 0
const frameScrolled = new Map<number, number>()
let frameLanding = 0
// The cross-fade does not move the window itself: on /manage the router scrolls once the old page has gone (Nuxt waits
// for the transition), so here too.
function frameFaded() {
  if (frameTransition.value === PAGE_FADE) window.scrollTo({ top: frameLanding, left: 0, behavior: 'instant' })
}
function frameGo(to: string) {
  if (to === framePath.value) return
  framePending = pageLinkDirection(to, framePath.value)
  sgRouter.push({ query: { ...sgRoute.query, frame: to } })
}
onMounted(() => {
  framePosition = window.history.state?.position ?? 0
  frameGrowLater(framePath.value)
})
onBeforeUnmount(() => clearTimeout(frameGrowTimer))
// Before the mock pages swap (flush: 'pre'), like the plugin's guard before a real one. The window goes to the frame's
// top if that is above the screen, as a real page lands at its top, and otherwise stays.
watch(framePath, () => {
  const position = (window.history.state?.position as number | undefined) ?? 0
  setPageDirection(framePending ?? (position < framePosition ? 'back' : 'forward'))
  const frame = document.querySelector('[data-section="manage-frame"] [data-page-frame]')
  const top = frame ? frame.getBoundingClientRect().top + window.scrollY - 120 : window.scrollY
  // Solo, the window lands as on /manage (plugins/page-slide): at the top, or going through history at the saved spot.
  frameScrolled.set(framePosition, window.scrollY)
  const popped = framePending === null
  frameLanding = frameSolo.value
    ? popped
      ? (frameScrolled.get(position) ?? 0)
      : 0
    : Math.min(window.scrollY, Math.max(0, top))
  setPageLanding(frameLanding)
  frameGrown.value = null
  frameGrowLater(framePath.value)
  framePending = null
  framePosition = position
})

// Manage lists: the inbox, the review queue (chips, select mode, batch bar) and the review action bar, with mock items.
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 15)).toISOString()
const ana = { id: 'u1', name: 'Ana Ruiz', email: null }
const ben = { id: 'u2', name: 'Ben Okafor', email: null }
const mockMine: ManageListItem[] = [
  { kind: 'event', id: 11, title: 'Winter Market on Court Street', status: 'draft', updatedAt: day(1), date: '2026-12-12', partner: 1, mine: true, returnNote: 'Add the start time, and a photo that isn’t a flyer.\nThanks!', imported: false, importedFrom: null },
  { kind: 'podcast', id: 12, title: 'Episode 14: Main Street grants', status: 'in_review', updatedAt: day(2), date: null, partner: null, mine: true, returnNote: null, imported: false, importedFrom: null },
  { kind: 'business', id: 13, title: 'Tioga Coffee Roasters', status: 'draft', updatedAt: day(2), date: null, partner: null, mine: true, returnNote: null, imported: false, importedFrom: null },
  { kind: 'promotion', id: 14, title: 'Holiday shopping guide', status: 'published', updatedAt: day(1), date: null, partner: null, mine: true, returnNote: null, imported: false, importedFrom: null },
  { kind: 'event', id: 15, title: 'After Hours mixer at Riverside Bakery', status: 'in_review', updatedAt: day(2), date: '2026-12-18', partner: 1, mine: false, returnNote: null, imported: true, importedFrom: { provider: 'chambermaster', name: 'ChamberMaster / GrowthZone', label: null } },
]
const mockQueue: ReviewQueueItem[] = [
  { kind: 'event', id: 21, title: 'Chamber breakfast: 2027 outlook', status: 'in_review', updatedAt: day(1), submitter: ana, partner: { id: 1, name: orgs[0]!.name } },
  { kind: 'event', id: 22, title: 'Small business office hours', status: 'in_review', updatedAt: day(1), submitter: ana, partner: { id: 1, name: orgs[0]!.name } },
  { kind: 'event', id: 23, title: 'Ribbon cutting: Riverside Bakery', status: 'in_review', updatedAt: day(2), submitter: ana, partner: { id: 1, name: orgs[0]!.name } },
  { kind: 'story', id: 24, title: 'Arts council names 2027 fellows', status: 'in_review', updatedAt: day(2), submitter: ben, partner: { id: 2, name: orgs[1]!.name } },
  { kind: 'business', id: 25, title: 'Owego Hardware', status: 'in_review', updatedAt: day(3), submitter: ben, partner: null },
  { kind: 'podcast', id: 26, title: 'Episode 15: Broadband in the hills', status: 'in_review', updatedAt: day(3), submitter: ana, partner: null },
  { kind: 'event', id: 27, title: 'After Hours mixer at Riverside Bakery', status: 'in_review', updatedAt: day(3), submitter: ana, partner: { id: 1, name: orgs[0]!.name }, source: 'c-cm', importedFrom: { provider: 'chambermaster', name: 'ChamberMaster / GrowthZone', label: null } },
  { kind: 'event', id: 28, title: 'Small business saturday kickoff', status: 'in_review', updatedAt: day(3), submitter: ana, partner: { id: 1, name: orgs[0]!.name }, source: 'c-cm', importedFrom: { provider: 'chambermaster', name: 'ChamberMaster / GrowthZone', label: null } },
  { kind: 'event', id: 29, title: 'Gallery night: winter show', status: 'in_review', updatedAt: day(3), submitter: ben, partner: { id: 2, name: orgs[1]!.name }, source: 'c-ics', importedFrom: { provider: 'ical', name: 'Calendar feed (iCal)', label: 'Gallery calendar' } },
]
const queueKind = ref('')
const queueOrg = ref('')
const queueSource = ref('')

// Integrations: the list in each status, owner and editor views, the connect sheet for both providers, an imported item.
const sgNow = new Date(Date.UTC(2026, 11, 3, 18))
const hoursAgo = (h: number) => new Date(sgNow.getTime() - h * 3_600_000).toISOString()
const sgProviders: IntegrationProviderInfo[] = [
  {
    id: 'chambermaster',
    name: 'ChamberMaster / GrowthZone',
    description: 'Imports the events your association publishes in ChamberMaster or GrowthZone.',
    needsSecret: true,
    fields: [
      { key: 'association', label: 'Association ID', kind: 'number', required: true, hint: 'The number ChamberMaster gave your association.', placeholder: '1234' },
      { key: 'secret', label: 'API key', kind: 'secret', required: true, hint: 'Stored encrypted. It is never shown again; only its last four characters.' },
    ],
  },
  {
    id: 'ical',
    name: 'Calendar feed (iCal)',
    description: 'Any public calendar link (.ics): Google Calendar, Outlook, Eventbrite, Localist and most others.',
    needsSecret: false,
    fields: [
      { key: 'url', label: 'Calendar address', kind: 'url', required: true, hint: 'The public “iCal” or “.ics” link of the calendar. It must start with https://', placeholder: 'https://calendar.example.org/events.ics' },
    ],
  },
]
const sgItems: ManageIntegration[] = [
  { id: 'c1', provider: 'chambermaster', providerName: 'ChamberMaster / GrowthZone', label: null, status: 'active', lastSyncAt: hoursAgo(3), lastSyncCount: 42, lastError: null, config: { association: 1234 }, hasSecret: true, secretLast4: '7f3a' },
  { id: 'c2', provider: 'ical', providerName: 'Calendar feed (iCal)', label: 'Workshops calendar', status: 'active', lastSyncAt: hoursAgo(9), lastSyncCount: 6, lastError: 'The calendar didn’t answer in 10 seconds.', config: { url: 'https://calendar.example.org/workshops.ics' } },
  { id: 'c3', provider: 'ical', providerName: 'Calendar feed (iCal)', label: 'Summer series', status: 'paused', lastSyncAt: hoursAgo(80), lastSyncCount: 0, lastError: null, config: { url: 'https://calendar.example.org/summer.ics' } },
  { id: 'c4', provider: 'chambermaster', providerName: 'ChamberMaster / GrowthZone', label: 'Old association', status: 'error', lastSyncAt: hoursAgo(200), lastSyncCount: 18, lastError: 'ChamberMaster refused the key.', config: { association: 999 }, hasSecret: true, secretLast4: null },
]
const sgOwner: ManageIntegrationList = { partner: 1, canManage: true, secretsReady: true, providers: sgProviders, items: sgItems }
const sgEditor: ManageIntegrationList = {
  partner: 1,
  canManage: false,
  secretsReady: true,
  providers: [],
  items: sgItems.map(({ config: _c, hasSecret: _h, secretLast4: _s, ...rest }) => rest),
}
const sgEmpty: ManageIntegrationList = { ...sgOwner, items: [] }
const sgWait = () => new Promise((r) => setTimeout(r, 700))
// The mock refuses a feed whose address contains "bad", to show a failed test.
const sgApi: IntegrationApi = {
  async test(body) {
    await sgWait()
    if (JSON.stringify(body).includes('bad')) {
      return { ok: false, count: 0, sample: [], message: 'That address answered 404: check the link.' }
    }
    return { ok: true, count: 12, sample: [{ title: 'Chamber breakfast', date: '2026-12-10' }, { title: 'Ribbon cutting', date: '2026-12-12' }], message: null }
  },
  async create(body) {
    await sgWait()
    const p = sgProviders.find((x) => x.id === body.provider)!
    return { id: `new-${Date.now()}`, provider: p.id, providerName: p.name, label: body.label, status: 'active', lastSyncAt: null, lastSyncCount: null, lastError: null, config: body.config, ...(p.needsSecret ? { hasSecret: true, secretLast4: body.secret?.slice(-4) ?? null } : {}) }
  },
  async update(id, body) {
    await sgWait()
    const item = sgItems.find((i) => i.id === id)!
    return { ...item, ...(body.status ? { status: body.status } : {}), ...(body.secret ? { hasSecret: true, secretLast4: body.secret.slice(-4) } : {}) }
  },
  async check() {
    await sgWait()
    return { ok: true, count: 42, sample: [], message: null }
  },
  async sync(id) {
    await sgWait()
    return { id, ok: true, fetched: 42, created: 3, updated: 1, retired: 0, unchanged: 38, status: 'active', error: null }
  },
  async remove() {
    await sgWait()
    return { retired: 3, kept: 12 }
  },
}
const sgConnect = ref<IntegrationProviderInfo['id'] | 'pick' | null>(null)
const sgConnectOpen = computed({
  get: () => sgConnect.value !== null,
  set: (v: boolean) => {
    if (!v) sgConnect.value = null
  },
})
const sgImported = {
  title: 'After Hours mixer at Riverside Bakery',
  date: '2026-12-18',
  time: '17:30:00',
  location: 'Riverside Bakery, 12 Front St, Owego',
  description: '<p>Meet other members over coffee and pastries.</p><p>Free for members; $10 at the door.</p>',
  admission: 'Free for members',
  registration_url: 'https://chamber.example.org/events/after-hours',
  contact: 'Ana Ruiz',
  contact_email: 'events@chamber.example.org',
}
// Approves all but the first item, which "someone already changed", to show a partial failure.
async function mockApprove(list: { kind: ManageKind; id: string | number }[]): Promise<ReviewBatchResult> {
  await new Promise((r) => setTimeout(r, 600))
  const results = list.map((i, n) =>
    n === 0
      ? { ...i, ok: false, status: null, code: 409, message: 'Someone already changed this item. Reload the queue.' }
      : { ...i, ok: true, status: 'published' as const, code: null, message: null },
  )
  return { approved: results.length - 1, failed: 1, results }
}
const reviewBusy = ref<ReviewAction | null>(null)
function mockDecide(action: ReviewAction) {
  reviewBusy.value = action
  setTimeout(() => (reviewBusy.value = null), 900)
}
const sheetOpen = ref(false)
const dialogOpen = ref(false)
const search = useSearchOpen()
const haptic = useHaptic()
</script>

<template>
  <div :class="!frameSolo && 'mx-auto max-w-6xl px-4 pt-[calc(var(--header-h)+2rem)] pb-16 md:px-8'">
    <template v-if="!frameSolo">
      <p class="eyebrow text-ink-muted">Kit</p>
      <h1 class="font-light text-5xl uppercase">Styleguide</h1>
      <p class="mt-2 max-w-2xl text-ink-muted">
        Tokens, materials and wrappers for the SO-TIER portal. Everything below renders twice: the light theme, and a
        <code>.dark</code> subtree. Rules: glass on chrome and floating controls only, content on solid surfaces, no glass
        on glass, blur at most 20px.
      </p>

      <div v-for="theme in themes" :key="theme.key" :class="theme.cls">
        <section class="mt-12 space-y-10 rounded-[var(--radius-panel)] bg-background p-5 text-foreground md:p-8" :data-theme-preview="theme.key">
          <h2 class="eyebrow text-accent-ink">{{ theme.key }} theme</h2>

          <div>
            <h3 class="mb-3 font-regular text-lg">Brand and surface tokens</h3>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
              <div v-for="[name, cls] in [...brand, ...surfaces]" :key="name" class="space-y-1">
                <div class="h-14 rounded-xl border border-glass-border" :class="cls" />
                <p class="text-[11px] text-ink-muted">{{ name }}</p>
              </div>
            </div>
            <p class="mt-4 text-sm text-ink-muted">
              Type: <span class="font-sans">Proxima Nova Light</span>,
              <span class="font-regular">Regular</span>, <span class="font-bold">Bold</span>,
              <span class="font-serif">Bauer Bodoni</span>. Eyebrow: <span class="eyebrow">Southern Tier</span>
            </p>
            <p class="mt-2 text-xs text-ink-muted">
              Motion: --ease-ios, --ease-spring, --duration-fast/base/slow. Radii: --radius-control, -card, -panel. Safe areas:
              --safe-top/right/bottom/left. Layout: --header-h, --toolbar-h.
            </p>
          </div>

          <div>
            <h3 class="mb-3 font-regular text-lg">Materials (over a photographic backdrop)</h3>
            <div
              class="grid gap-4 rounded-[var(--radius-card)] p-5 sm:grid-cols-2"
              style="background: linear-gradient(135deg, #00bfff, #502989 55%, #ff005c)"
            >
              <div class="glass rounded-2xl p-4">.glass<br /><span class="text-xs text-ink-muted">floating panels</span></div>
              <div class="glass-bar rounded-2xl p-4">.glass-bar<br /><span class="text-xs text-ink-muted">header, toolbar</span></div>
              <div class="glass-surface rounded-2xl p-4">.glass-surface<br /><span class="text-xs text-ink-muted">floating controls</span></div>
              <div class="flex flex-col justify-center">
                <AppInput v-model="demo.over" placeholder="AppInput: the field look (16px)" aria-label="Field over a backdrop" />
              </div>
            </div>
            <p class="mt-2 text-xs text-ink-muted">
              Content stays solid: <code>.card-surface</code>, <code>.ios-group</code>. Glass falls back to a solid fill without
              backdrop-filter and under reduced transparency / increased contrast.
            </p>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              <div class="ios-group">
                <div v-for="n in 3" :key="n" class="ios-press flex items-center justify-between px-4 py-3">
                  <span>.ios-group row {{ n }}</span>
                  <Icon name="lucide:chevron-right" class="size-4 text-ink-muted" />
                </div>
              </div>
              <div class="flex items-center gap-4">
                <button class="ios-press card-surface px-5 py-3">.ios-press (press me)</button>
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <h3 class="font-regular text-lg">AppButton</h3>
            <div class="flex flex-wrap items-center gap-3">
              <AppButton variant="default">Default</AppButton>
              <AppButton variant="brand">Brand</AppButton>
              <AppButton variant="outline">Outline</AppButton>
              <AppButton variant="secondary">Secondary</AppButton>
              <AppButton variant="ghost">Ghost</AppButton>
              <AppButton variant="glass" size="icon" aria-label="Search" @click="search.toggle()">
                <Icon name="lucide:search" class="size-4" />
              </AppButton>
              <AppButton variant="brand" size="lg" to="/partners">As link</AppButton>
              <AppButton size="xs" @click="haptic.success()">v-haptic xs</AppButton>
            </div>
          </div>

          <div class="space-y-4">
            <h3 class="font-regular text-lg">Fields</h3>
            <p class="max-w-2xl text-sm text-ink-muted">
              One pill for every control: 44px tall, 16px text, <code>--radius-field</code>; a textarea keeps the pill’s corner
              (<code>--radius-field-multiline</code>). Each row is empty, filled, invalid, disabled. Click one to see focus.
              <code>AppField</code> supplies the label, hint, error and the id and aria wiring.
            </p>
            <div class="card-surface grid gap-5 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
              <AppField label="AppInput" hint="Empty, with a placeholder.">
                <AppInput v-model="demo.inputEmpty" placeholder="name@example.org" type="email" />
              </AppField>
              <AppField label="Filled" required>
                <AppInput v-model="demo.input" />
              </AppField>
              <AppField label="Invalid" error="Enter a full email address.">
                <AppInput v-model="demo.inputBad" type="email" />
              </AppField>
              <AppField label="Disabled">
                <AppInput v-model="demo.input" disabled />
              </AppField>

              <AppField label="With an icon">
                <AppInput v-model="demo.searchEmpty" type="search" icon="search" placeholder="Search" />
              </AppField>
              <AppField label="Icon and trailing slot">
                <AppInput v-model="demo.search" icon="search">
                  <template #trailing>
                    <AppButton variant="ghost" size="icon-sm" aria-label="Clear" @click="demo.search = ''">
                      <Icon name="lucide:x" class="size-4" />
                    </AppButton>
                  </template>
                </AppInput>
              </AppField>
              <AppField label="Trailing unit" error="Enter a number.">
                <AppInput v-model="demo.amount" inputmode="decimal">
                  <template #trailing><span class="pr-2.5 text-sm text-ink-muted">USD</span></template>
                </AppInput>
              </AppField>
              <AppField label="Date">
                <AppInput v-model="demo.date" type="date" />
              </AppField>

              <AppField label="AppSelect" hint="Empty: the placeholder option.">
                <AppSelect v-model="demo.selectEmpty" :options="counties" placeholder="Choose…" />
              </AppField>
              <AppField label="Filled, with an icon">
                <AppSelect v-model="demo.select" :options="counties" placeholder="All counties" icon="map-pin" />
              </AppField>
              <AppField label="Invalid" error="Choose a county.">
                <AppSelect v-model="demo.selectEmpty" :options="counties" placeholder="Choose…" />
              </AppField>
              <AppField label="Disabled">
                <AppSelect v-model="demo.select" :options="counties" disabled />
              </AppField>

              <AppField label="AppTextarea" hint="Empty.">
                <AppTextarea v-model="demo.textEmpty" :rows="3" placeholder="Say what to change" />
              </AppField>
              <AppField label="Filled">
                <AppTextarea v-model="demo.text" :rows="3" />
              </AppField>
              <AppField label="Invalid" error="Add a note to return it.">
                <AppTextarea v-model="demo.textEmpty" :rows="3" />
              </AppField>
              <AppField label="Disabled">
                <AppTextarea v-model="demo.text" :rows="3" disabled />
              </AppField>

              <AppCheckbox v-model="demo.checkOff">AppCheckbox, off</AppCheckbox>
              <AppCheckbox v-model="demo.checkOn">On</AppCheckbox>
              <AppField error="Tick this to continue.">
                <AppCheckbox v-model="demo.checkBad">Invalid</AppCheckbox>
              </AppField>
              <AppCheckbox v-model="demo.checkOn" disabled>Disabled</AppCheckbox>

              <AppSwitch v-model="demo.switchOff">AppSwitch, off</AppSwitch>
              <AppSwitch v-model="demo.switchOn">On</AppSwitch>
              <AppField error="Turn this on to sync.">
                <AppSwitch v-model="demo.switchBad">Invalid</AppSwitch>
              </AppField>
              <AppSwitch v-model="demo.switchOn" disabled>Disabled</AppSwitch>
            </div>
          </div>

          <div class="space-y-4">
            <h3 class="font-regular text-lg">Manage shell</h3>
            <p class="max-w-2xl text-sm text-ink-muted">
              <code>ManageNav</code> (rail from lg, strip of pills below, both solid) and <code>ManageTitle</code>, with
              mock entries. In <code>ManagePage</code> the strip is sticky under the header and slides away on scroll down;
              the rail is sticky in the first column. The site header and toolbar never change inside /manage.
            </p>
            <div v-for="p in personas" :key="p.key" class="space-y-3" :data-persona="p.key">
              <p class="eyebrow text-ink-muted">{{ p.label }}</p>
              <ManageNav layout="strip" :items="p.items" :partners="p.partners" :badges="p.badges" :current="p.current" />
              <div class="flex flex-col gap-6 rounded-[var(--radius-card)] bg-surface-sunken p-4 md:flex-row md:p-6">
                <ManageNav
                  layout="rail"
                  :items="p.items"
                  :partners="p.partners"
                  :badges="p.badges"
                  :current="p.current"
                />
                <div class="min-w-0 flex-1">
                  <ManageTitle
                    :title="p.key === 'admin' ? 'Review' : p.key === 'contributor' ? orgs[0]!.name : 'Hi, Sam'"
                    :back="p.key === 'admin' ? '/styleguide' : undefined"
                  >
                    {{
                      p.key === 'admin'
                        ? 'Approve to publish, or return with a note saying what to change.'
                        : 'Submit events, listings, podcasts and featured spots.'
                    }}
                    <template v-if="p.key !== 'member'" #actions>
                      <ManageOrgSwitcher
                        v-if="p.partners.length > 1"
                        :current="1"
                        :partners="p.partners"
                        preview
                        class="lg:hidden"
                      />
                      <AppButton size="sm" variant="outline">
                        <Icon name="lucide:toggle-right" class="size-4" />
                        Status
                      </AppButton>
                      <AppButton size="sm">View page</AppButton>
                    </template>
                  </ManageTitle>
                  <AppSkeleton :lines="4" />
                </div>
              </div>
            </div>
          </div>

          <div class="space-y-4" data-section="manage-lists">
            <h3 class="font-regular text-lg">Manage lists</h3>
            <p class="max-w-2xl text-sm text-ink-muted">
              The overview as an inbox (<code>ManageInbox</code>, blocks hidden when empty, one <code>ManageNewButton</code>),
              the review queue (<code>ManageQueue</code>: chips by kind and organization, Select for batch approval; this
              mock fails the first item to show a partial failure), the review decision bar (<code>ManageReviewBar</code>)
              and the batch bar. Rows and actions are at least 44px. In a page the bars are sticky above the toolbar.
            </p>
            <div class="grid gap-8 lg:grid-cols-2">
              <div class="flex min-w-0 flex-col gap-4">
                <div class="flex items-center justify-between gap-3">
                  <p class="eyebrow text-ink-muted">Inbox (staff)</p>
                  <ManageNewButton :org="{ id: 1, name: orgs[0]!.name }" switchable />
                </div>
                <ManageInbox :items="mockMine" :queue="mockQueue" />
              </div>
              <div class="flex min-w-0 flex-col gap-4">
                <p class="eyebrow text-ink-muted">Review queue</p>
                <ManageQueue
                  v-model:kind="queueKind"
                  v-model:org="queueOrg"
                  v-model:source="queueSource"
                  :items="mockQueue"
                  :approve="mockApprove"
                  preview
                />
                <p class="eyebrow text-ink-muted">Batch bar</p>
                <ManageActionBar :sticky="false">
                  <template #lead><span class="font-bold">3 selected</span></template>
                  <AppButton size="default">Select all 6</AppButton>
                  <AppButton variant="brand" size="default">
                    <Icon name="lucide:check-check" class="size-4" />
                    Approve 3
                  </AppButton>
                </ManageActionBar>
                <p class="eyebrow text-ink-muted">Review bar: in review, live</p>
                <ManageReviewBar
                  status="in_review"
                  :busy="reviewBusy"
                  has-next
                  preview
                  @approve="mockDecide('approve')"
                  @return="mockDecide('return')"
                  @unpublish="mockDecide('unpublish')"
                />
                <ManageReviewBar status="published" preview @unpublish="mockDecide('unpublish')" />
                <p class="eyebrow text-ink-muted">Partner content (ManageItemList)</p>
                <ManageItemList :items="mockMine" />
              </div>
            </div>
          </div>

          <div class="space-y-4" data-section="integrations">
            <h3 class="font-regular text-lg">Integrations</h3>
            <p class="max-w-2xl text-sm text-ink-muted">
              <code>/manage/partner/&lt;id&gt;/integrations</code>: <code>ManageIntegrations</code> with mock data and a mock
              API (a feed address containing “bad” fails its test). Owners and staff tap a row for its actions; editors see
              the list only. Imported events are read-only (<code>ManageImportedItem</code>) and carry an “Imported” mark in
              lists; the review queue above has Calendar chips for one feed’s batch.
            </p>
            <div class="flex flex-wrap gap-3">
              <AppButton size="default" class="min-h-11" @click="sgConnect = 'pick'">Connect sheet: choose</AppButton>
              <AppButton size="default" class="min-h-11" @click="sgConnect = 'chambermaster'">Connect: ChamberMaster</AppButton>
              <AppButton size="default" class="min-h-11" @click="sgConnect = 'ical'">Connect: calendar feed</AppButton>
            </div>
            <div class="grid gap-8 lg:grid-cols-2">
              <div class="flex min-w-0 flex-col gap-4">
                <p class="eyebrow text-ink-muted">Owner: every status</p>
                <ManageIntegrations :list="sgOwner" :partner-name="orgs[0]!.name" :api="sgApi" :now="sgNow" />
                <p class="eyebrow text-ink-muted">Owner: nothing connected</p>
                <ManageIntegrations :list="sgEmpty" :partner-name="orgs[0]!.name" :api="sgApi" :now="sgNow" />
              </div>
              <div class="flex min-w-0 flex-col gap-4">
                <p class="eyebrow text-ink-muted">Editor: status only</p>
                <ManageIntegrations :list="sgEditor" :partner-name="orgs[0]!.name" :api="sgApi" :now="sgNow" />
                <p class="eyebrow text-ink-muted">Imported event (item page)</p>
                <ManageImportedItem
                  kind="event"
                  :values="sgImported"
                  :source="{ provider: 'chambermaster', name: 'ChamberMaster / GrowthZone', label: null }"
                />
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <h3 class="font-regular text-lg">AppSegmented</h3>
            <AppSegmented
              v-model="view"
              label="View"
              :options="[
                { value: 'map', label: 'Map', icon: 'map' },
                { value: 'list', label: 'List', icon: 'list' },
                { value: 'calendar', label: 'Calendar' },
              ]"
            />
          </div>

          <div class="space-y-4">
            <h3 class="font-regular text-lg">AppCard, AppSkeleton, AppEmpty</h3>
            <div class="grid gap-4 md:grid-cols-3">
              <AppCard>
                <p class="eyebrow text-ink-muted">Partner</p>
                <p class="mt-1 text-lg">Static card</p>
                <p class="text-sm text-ink-muted">Content on a solid surface.</p>
              </AppCard>
              <AppCard to="/partners" interactive>
                <p class="eyebrow text-ink-muted">Link</p>
                <p class="mt-1 text-lg">Interactive card</p>
                <p class="text-sm text-ink-muted">Presses like an iOS row.</p>
              </AppCard>
              <AppSkeleton shape="card" />
            </div>
            <AppSkeleton :lines="3" class="max-w-md" />
            <AppCard padding="none"><AppEmpty title="No partners match" description="Try removing a filter." icon="search-x"><AppButton>Reset filters</AppButton></AppEmpty></AppCard>
          </div>

          <div class="space-y-4">
            <h3 class="font-regular text-lg">AppSheet, AppDialog, AppPageHeader, AppNextStep</h3>
            <div class="flex flex-wrap gap-3">
              <AppButton variant="default" @click="sheetOpen = true">Open sheet (phone) / dialog (desktop)</AppButton>
              <AppButton variant="outline" @click="dialogOpen = true">Open dialog</AppButton>
            </div>
            <AppPageHeader class="rounded-[var(--radius-card)] !pt-10" size="sm" eyebrow="Discover" title="Page header">
              Hero text sits on a navy scrim; pass an image for a photo.
            </AppPageHeader>
            <AppNextStep
              class="!px-0"
              title="Ready for the next step?"
              description="Every page ends with one clear thing to do."
              :actions="[{ label: 'Find a partner', to: '/partners' }, { label: 'Browse events', to: '/events', variant: 'outline' }]"
            />
          </div>
        </section>
      </div>
    </template>

    <section
      :class="!frameSolo && 'mt-12 space-y-4 rounded-[var(--radius-panel)] bg-background p-5 text-foreground md:p-8'"
      data-section="manage-frame"
    >
      <h3 v-if="!frameSolo" class="font-regular text-lg">Manage frame and transitions</h3>
      <p v-if="!frameSolo" class="max-w-2xl text-sm text-ink-muted">
        <code>ManageFrame</code> as <code>/manage</code> renders it once (<code>pages/manage.vue</code>), with mock
        entries and mock pages. Pick an entry, or a row to go deeper, then use the browser's Back: only the content
        column slides (the strip below lg, the rail from lg, stay still), clipped to the column and to the chrome on
        screen, and the column keeps its height until the old page has gone. Reduced motion cross-fades. This one
        follows the site's theme (the header's toggle). Overview is short, Review tall, Submit grows after a moment;
        open <NuxtLink :to="{ query: { solo: '1', frame: framePath } }" class="underline">the frame alone</NuxtLink> to
        see it as on <code>/manage</code>, footer included.
      </p>
      <AppSwitch v-if="!frameSolo" v-model="frameFade">Cross-fade, as under reduced motion</AppSwitch>
      <ManageFrame
        :class="
          !frameSolo &&
          'min-h-0 rounded-[var(--radius-card)] bg-background px-4 pt-4 pb-4 ring-1 ring-border md:px-6 md:pt-6 md:pb-6'
        "
      >
        <template #nav>
          <ManageNav :items="frameItems" :partners="orgs.slice(0, 1)" :badges="{ review: 4 }" :current="framePath" @select="frameGo" />
        </template>
        <Transition v-bind="frameTransition" @after-leave="frameFaded">
          <ManagePage :key="framePath" class="flex flex-col gap-6" :data-frame-page="framePath">
            <ManageTitle
              :title="framePath.split('/').length > 3 && frameItem.to !== framePath ? `${frameItem.label}: detail` : frameItem.label"
            >
              Mock page for <code>{{ framePath }}</code>, {{ frameRows }} rows.
            </ManageTitle>
            <div class="ios-group divide-y divide-border overflow-hidden" data-frame-list>
              <button
                v-for="n in frameRows"
                :key="n"
                type="button"
                class="ios-press flex min-h-20 w-full items-center justify-between gap-4 p-4 text-left"
                @click="frameGo(`${frameItem.to}/${n}`)"
              >
                <span>
                  <span class="block font-regular">{{ frameItem.label }} row {{ n }}</span>
                  <span class="text-sm text-ink-muted">
                    {{ framePath === FRAME_GROWS && frameGrown !== framePath ? 'Loading…' : 'Open a detail page (forward)' }}
                  </span>
                </span>
                <Icon name="lucide:chevron-right" class="size-5 text-ink-muted" />
              </button>
            </div>
          </ManagePage>
        </Transition>
      </ManageFrame>
    </section>

    <AppSheet v-model:open="sheetOpen" title="Sheet" description="Drag the grabber. Detents at 55% and 92%.">
      <p v-for="n in 12" :key="n" class="py-2 text-ink-muted">Sheet content line {{ n }}</p>
    </AppSheet>
    <ManageIntegrationConnect
      v-model:open="sgConnectOpen"
      :providers="sgProviders"
      :secrets-ready="true"
      :api="sgApi"
      :provider="sgConnect === 'pick' || sgConnect === null ? undefined : sgConnect"
    />
    <AppDialog v-model:open="dialogOpen" title="Dialog" description="Solid surface, centered.">
      <p class="text-ink-muted">Dialog body.</p>
      <template #footer><AppButton variant="default" @click="dialogOpen = false">Done</AppButton></template>
    </AppDialog>
  </div>
</template>
