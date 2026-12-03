<script setup lang="ts">
/**
 * ManageInbox: the overview as an inbox, in order: Needs your changes, Waiting for review (staff), In review, Drafts,
 * then everything else the person sent. Each block is hidden when empty; with nothing at all, one empty state.
 *
 *   <ManageInbox :items="mine" :queue="me.staff ? queue : null" />
 *
 * `queue` is staff's review queue (null for everyone else): the first five show, the count is in the heading.
 */
import type { ManageListItem, ReviewQueueItem } from '#shared/types/manage'

const props = withDefaults(defineProps<{ items: ManageListItem[]; queue?: ReviewQueueItem[] | null }>(), {
  queue: null,
})
const blocks = computed(() => inboxBlocks(props.items))
const waiting = computed(() => props.queue?.slice(0, 5) ?? [])
const nothing = computed(() => !props.items.length && !waiting.value.length)
</script>

<template>
  <div class="flex flex-col gap-8">
    <section v-if="blocks.returned.length" aria-labelledby="inbox-returned" class="flex flex-col gap-2">
      <h2 id="inbox-returned" class="eyebrow px-1 text-orange-700 dark:text-orange-300">
        Needs your changes · {{ blocks.returned.length }}
      </h2>
      <ManageItemList :items="blocks.returned" />
    </section>

    <section v-if="waiting.length" aria-labelledby="inbox-waiting" class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-3 px-1">
        <h2 id="inbox-waiting" class="eyebrow text-amber-700 dark:text-amber-300">
          Waiting for review · {{ props.queue!.length }}
        </h2>
        <NuxtLink
          to="/manage/review"
          class="ios-press -my-2 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-accent-ink"
        >
          {{ props.queue!.length > waiting.length ? 'See all' : 'Open queue' }}
          <Icon name="lucide:chevron-right" class="size-4" aria-hidden="true" />
        </NuxtLink>
      </div>
      <ul class="ios-group">
        <li v-for="item in waiting" :key="`${item.kind}:${item.id}`">
          <ManageListRow
            :kind="item.kind"
            :title="item.title"
            :meta="queueMeta(item)"
            :to="`/manage/review/${item.kind}/${item.id}`"
          />
        </li>
      </ul>
    </section>

    <section v-if="blocks.inReview.length" aria-labelledby="inbox-review" class="flex flex-col gap-2">
      <h2 id="inbox-review" class="eyebrow px-1 text-ink-muted">In review · {{ blocks.inReview.length }}</h2>
      <ManageItemList :items="blocks.inReview" />
    </section>

    <section v-if="blocks.drafts.length" aria-labelledby="inbox-drafts" class="flex flex-col gap-2">
      <h2 id="inbox-drafts" class="eyebrow px-1 text-ink-muted">Drafts · {{ blocks.drafts.length }}</h2>
      <ManageItemList :items="blocks.drafts" />
    </section>

    <section v-if="blocks.done.length" aria-labelledby="inbox-done" class="flex flex-col gap-2">
      <h2 id="inbox-done" class="eyebrow px-1 text-ink-muted">Live and withdrawn</h2>
      <ManageItemList :items="blocks.done" />
    </section>

    <div v-if="nothing" class="ios-group">
      <AppEmpty
        icon="inbox"
        title="Nothing needs you"
        description="What you send shows up here, with its review status. Start with New."
      />
    </div>
  </div>
</template>
