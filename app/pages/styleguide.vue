<script setup lang="ts">
// Hidden kit page (not in the navigation, noindex): every token, material and App* wrapper, each shown in light and dark
// side by side (a `.dark` wrapper re-themes its subtree because the tokens hang off that class).
import type { ManageKind, ReviewAction } from '#shared/utils/manage'
import type { ManageListItem, ReviewBatchResult, ReviewQueueItem } from '#shared/types/manage'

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
// Manage lists: the inbox, the review queue (chips, select mode, batch bar) and the review action bar, with mock items.
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 15)).toISOString()
const ana = { id: 'u1', name: 'Ana Ruiz', email: null }
const ben = { id: 'u2', name: 'Ben Okafor', email: null }
const mockMine: ManageListItem[] = [
  { kind: 'event', id: 11, title: 'Winter Market on Court Street', status: 'draft', updatedAt: day(1), date: '2026-12-12', partner: 1, mine: true, returnNote: 'Add the start time, and a photo that isn’t a flyer.\nThanks!', imported: false, importedFrom: null },
  { kind: 'podcast', id: 12, title: 'Episode 14: Main Street grants', status: 'in_review', updatedAt: day(2), date: null, partner: null, mine: true, returnNote: null, imported: false, importedFrom: null },
  { kind: 'business', id: 13, title: 'Tioga Coffee Roasters', status: 'draft', updatedAt: day(2), date: null, partner: null, mine: true, returnNote: null, imported: false, importedFrom: null },
  { kind: 'promotion', id: 14, title: 'Holiday shopping guide', status: 'published', updatedAt: day(1), date: null, partner: null, mine: true, returnNote: null, imported: false, importedFrom: null },
]
const mockQueue: ReviewQueueItem[] = [
  { kind: 'event', id: 21, title: 'Chamber breakfast: 2027 outlook', status: 'in_review', updatedAt: day(1), submitter: ana, partner: { id: 1, name: orgs[0]!.name } },
  { kind: 'event', id: 22, title: 'Small business office hours', status: 'in_review', updatedAt: day(1), submitter: ana, partner: { id: 1, name: orgs[0]!.name } },
  { kind: 'event', id: 23, title: 'Ribbon cutting: Riverside Bakery', status: 'in_review', updatedAt: day(2), submitter: ana, partner: { id: 1, name: orgs[0]!.name } },
  { kind: 'story', id: 24, title: 'Arts council names 2027 fellows', status: 'in_review', updatedAt: day(2), submitter: ben, partner: { id: 2, name: orgs[1]!.name } },
  { kind: 'business', id: 25, title: 'Owego Hardware', status: 'in_review', updatedAt: day(3), submitter: ben, partner: null },
  { kind: 'podcast', id: 26, title: 'Episode 15: Broadband in the hills', status: 'in_review', updatedAt: day(3), submitter: ana, partner: null },
]
const queueKind = ref('')
const queueOrg = ref('')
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
  <div class="mx-auto max-w-6xl px-4 pt-[calc(var(--header-h)+2rem)] pb-16 md:px-8">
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

    <AppSheet v-model:open="sheetOpen" title="Sheet" description="Drag the grabber. Detents at 55% and 92%.">
      <p v-for="n in 12" :key="n" class="py-2 text-ink-muted">Sheet content line {{ n }}</p>
    </AppSheet>
    <AppDialog v-model:open="dialogOpen" title="Dialog" description="Solid surface, centered.">
      <p class="text-ink-muted">Dialog body.</p>
      <template #footer><AppButton variant="default" @click="dialogOpen = false">Done</AppButton></template>
    </AppDialog>
  </div>
</template>
