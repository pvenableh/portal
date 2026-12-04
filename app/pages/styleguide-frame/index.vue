<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): short, shorter than the window. `?welcome=member|editor|owner|staff`
// adds the Getting started card (ManageWelcome) as that reader would see it, with lab controls: what the overview's
// data says (a name, a submission) and Reset (forgets this device's progress for the mock person). Without it the page
// stays as short as e2e/frame*.spec.ts expect.
import type { GuideSlug } from '#shared/guides'
import { browserGuideStorage, clearGuideProgress } from '~/utils/guideProgress'

useSeoMeta({ title: 'Lab: Overview', robots: 'noindex, nofollow' })

const WELCOME_READERS = GUIDE_LAB_READERS.filter((r) => r.value !== 'admin')
const welcome = useQueryParam('welcome', '')
const as = computed(() => WELCOME_READERS.find((r) => r.value === welcome.value)?.value ?? null)
const who = computed(() => guideLabReader(as.value ?? 'member'))
const userId = computed(() => `styleguide-${as.value ?? 'member'}`)
const named = ref(false)
const sent = ref(false)
const generation = ref(0)

function reset() {
  clearGuideProgress(browserGuideStorage(), userId.value)
  generation.value++
}
const guideHref = (slug: GuideSlug) => `/styleguide-frame/help-guide?slug=${slug}&as=${as.value ?? 'member'}`
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="overview">
    <ManageTitle title="Overview" :help="guideLabHelp('welcome', as ?? 'member')">A short page.</ManageTitle>

    <template v-if="as">
      <div class="flex flex-col gap-3 rounded-[var(--radius-card)] border border-dashed border-border p-4">
        <p class="eyebrow text-ink-muted">Lab controls</p>
        <div class="flex flex-wrap items-center gap-3">
          <AppSelect
            v-model="welcome"
            :options="WELCOME_READERS"
            icon="user-round"
            aria-label="Read as"
            class="max-w-xs"
          />
          <AppButton size="default" class="min-h-11" @click="reset">Reset</AppButton>
        </div>
        <div class="flex flex-wrap gap-x-6 gap-y-2">
          <AppSwitch v-model="named" label="Name added" />
          <AppSwitch v-model="sent" label="Sent something" />
        </div>
        <p class="text-sm text-ink-muted">
          Rows that open a page are buttons here: they only mark themselves opened. Hidden or finished: press Reset.
        </p>
      </div>
      <ManageWelcome
        :key="`${userId}-${generation}`"
        :user-id="userId"
        :who="who"
        :first-name="named ? 'Sam' : null"
        :items="sent ? 1 : 0"
        :row-href="() => null"
        :guide-href="guideHref"
      />
    </template>

    <div class="ios-group p-4">
      One row.
      <NuxtLink v-if="!as" to="/styleguide-frame?welcome=member" class="text-accent-ink underline">
        Show the Getting started card
      </NuxtLink>
    </div>
  </ManagePage>
</template>
