<script setup lang="ts">
/**
 * ManageKindPicker: the kinds a person may submit, as an inset list of links to /manage/new/<kind>. Kinds only a
 * partner may add (stories, opportunities) appear when they act for an organization, and go to that organization.
 *
 *   <ManageKindPicker :org="org" :switchable="me.partners.length > 1" @pick="open = false" />
 */
import { KIND_LABEL, MEMBER_KINDS, PARTNER_KINDS, type ManageKind } from '#shared/utils/manage'

const props = defineProps<{ org: { id: number; name: string } | null; switchable?: boolean }>()
const emit = defineEmits<{ pick: [kind: ManageKind] }>()
const blurbs: Record<ManageKind, string> = {
  event: 'Share an event on the regional calendar.',
  business: 'List a business in the regional directory.',
  podcast: 'An episode as an MP3, or a YouTube or Spotify link.',
  promotion: 'Ask for a featured spot on Discover.',
  story: 'News from your organization.',
  opportunity: 'A site or building for development.',
}
const rows = computed(() => [
  ...MEMBER_KINDS.map((kind) => ({ kind, to: `/manage/new/${kind}`, text: blurbs[kind] })),
  ...(props.org
    ? PARTNER_KINDS.filter((k) => !MEMBER_KINDS.includes(k)).map((kind) => ({
        kind,
        to: `/manage/new/${kind}?partner=${props.org!.id}`,
        text: `For ${props.org!.name}${props.switchable ? ' (you can change it)' : ''}`,
      }))
    : []),
])
</script>

<template>
  <ul class="ios-group">
    <li v-for="r in rows" :key="r.kind">
      <NuxtLink
        :to="r.to"
        class="ios-press flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-foreground/[0.03]"
        @click="emit('pick', r.kind)"
      >
        <span
          class="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-aqua/20 text-accent-ink"
          aria-hidden="true"
        >
          <Icon :name="`lucide:${KIND_LABEL[r.kind].icon}`" class="size-5" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="font-regular">{{ KIND_LABEL[r.kind].one }}</span>
          <span class="text-sm text-ink-muted">{{ r.text }}</span>
        </span>
        <Icon name="lucide:chevron-right" class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
      </NuxtLink>
    </li>
  </ul>
</template>
