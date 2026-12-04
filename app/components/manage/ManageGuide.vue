<script setup lang="ts">
/**
 * ManageGuide: one guide's sections (shared/guides), for the Help page and the help sheet. Phone first, on solid
 * surfaces (never glass): paragraphs, numbered steps (`ios-group`, the screen's icon beside each), notes, facts (a label
 * and value per row) and link rows. Only the sections, links and steps this reader may see are shown; `/manage/partner/:org`
 * becomes their organization. Section headings are h2 (`headingLevel` 3 inside a sheet or under another h2).
 *   <ManageGuide :guide="g" :who="guideReader(me, org)" />
 */
import type { Guide, GuideBlock, GuideReader } from '#shared/guides'
import { guideHref, linkHref, sectionsFor } from '#shared/guides'

const props = withDefaults(defineProps<{ guide: Guide; who: GuideReader; headingLevel?: 2 | 3 }>(), {
  headingLevel: 2,
})
const NuxtLink = resolveComponent('NuxtLink')
const uid = useId()

type Shown =
  | Exclude<GuideBlock, { type: 'steps' } | { type: 'link' }>
  | { type: 'steps'; steps: { text: string; icon?: string; href: string | null }[] }
  | { type: 'link'; label: string; icon?: string; href: string }

const sections = computed(() =>
  sectionsFor(props.guide, props.who).map((s) => ({
    heading: s.heading,
    blocks: s.blocks.flatMap((b): Shown[] => {
      if (b.type === 'steps') {
        return [
          {
            type: 'steps',
            steps: b.steps.map((st) => ({
              text: st.text,
              icon: st.icon,
              href: st.to ? guideHref(st.to, props.who) : null,
            })),
          },
        ]
      }
      if (b.type === 'link') {
        const href = linkHref(b, props.who)
        return href
          ? [{ type: 'link', label: b.label, icon: b.icon ?? ('guide' in b ? 'book-open' : undefined), href }]
          : []
      }
      return [b]
    }),
  })),
)
</script>

<template>
  <div class="flex flex-col gap-8">
    <section v-for="(section, i) in sections" :key="i" :aria-labelledby="`${uid}-${i}`" class="flex flex-col gap-3">
      <component :is="`h${headingLevel}`" :id="`${uid}-${i}`" class="font-regular text-lg leading-snug md:text-xl">
        {{ section.heading }}
      </component>

      <template v-for="(block, j) in section.blocks" :key="j">
        <p v-if="block.type === 'p'" class="max-w-prose leading-relaxed text-ink-muted">
          <ManageGuideText :text="block.text" />
        </p>

        <ol v-else-if="block.type === 'steps'" class="ios-group max-w-2xl" role="list">
          <li v-for="(step, k) in block.steps" :key="k">
            <component
              :is="step.href ? NuxtLink : 'div'"
              :to="step.href ?? undefined"
              class="flex min-h-11 items-start gap-3 px-4 py-3"
              :class="step.href && 'ios-press hover:bg-foreground/[0.03]'"
            >
              <span
                class="grid size-6 shrink-0 place-items-center rounded-full bg-brand-navy text-xs font-bold text-brand-aqua tabular-nums dark:bg-brand-aqua dark:text-brand-navy"
                aria-hidden="true"
              >
                {{ k + 1 }}
              </span>
              <Icon
                v-if="step.icon"
                :name="`lucide:${step.icon}`"
                class="mt-0.5 size-5 shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <span class="min-w-0 flex-1 leading-relaxed"><ManageGuideText :text="step.text" /></span>
              <Icon
                v-if="step.href"
                name="lucide:chevron-right"
                class="mt-1 size-4 shrink-0 text-ink-muted"
                aria-hidden="true"
              />
            </component>
          </li>
        </ol>

        <div
          v-else-if="block.type === 'note'"
          role="note"
          class="flex max-w-2xl gap-3 rounded-[var(--radius-card)] p-4 leading-relaxed"
          :class="block.tone === 'caution' ? 'bg-amber-500/12 text-foreground' : 'bg-surface-sunken text-foreground'"
        >
          <Icon
            :name="block.tone === 'caution' ? 'lucide:triangle-alert' : 'lucide:info'"
            class="mt-0.5 size-5 shrink-0"
            :class="block.tone === 'caution' ? 'text-amber-700 dark:text-amber-300' : 'text-ink-muted'"
            aria-hidden="true"
          />
          <p class="min-w-0 flex-1"><ManageGuideText :text="block.text" /></p>
        </div>

        <dl v-else-if="block.type === 'facts'" class="ios-group max-w-2xl">
          <div
            v-for="(fact, k) in block.facts"
            :key="k"
            class="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4"
          >
            <dt class="shrink-0 font-bold text-sm sm:w-28">{{ fact.label }}</dt>
            <dd class="min-w-0 flex-1 leading-relaxed text-ink-muted"><ManageGuideText :text="fact.value" /></dd>
          </div>
        </dl>

        <ul v-else-if="block.type === 'link'" class="ios-group max-w-2xl">
          <li>
            <NuxtLink
              :to="block.href"
              class="ios-press flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-foreground/[0.03]"
            >
              <Icon
                v-if="block.icon"
                :name="`lucide:${block.icon}`"
                class="size-5 shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <span class="min-w-0 flex-1 font-regular">{{ block.label }}</span>
              <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
      </template>
    </section>
  </div>
</template>
