<script setup lang="ts">
// /manage/new: choose what to submit. Partner-only kinds appear for people who act for an organization.
import { KIND_LABEL, MEMBER_KINDS, PARTNER_KINDS, type ManageKind } from '#shared/utils/manage'

definePageMeta({ layout: 'manage' })
useSeoMeta({ title: 'Submit', robots: 'noindex' })

const { me, org } = await useManage()
const partnerOnly = computed<ManageKind[]>(() =>
  org.value ? PARTNER_KINDS.filter((k) => !MEMBER_KINDS.includes(k)) : [],
)
</script>

<template>
  <div>
    <ManageHeading eyebrow="Submit" title="What would you like to share?" back="/manage">
      Everything is saved as a draft until you send it for review. SO-TIER staff publish it, or send it back with a
      note.
    </ManageHeading>
    <div class="grid gap-3 sm:grid-cols-2">
      <AppCard v-for="kind in MEMBER_KINDS" :key="kind" :to="`/manage/new/${kind}`" interactive>
        <div class="flex items-center gap-4">
          <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-aqua/20 text-accent-ink">
            <Icon :name="`lucide:${KIND_LABEL[kind].icon}`" class="size-5" />
          </span>
          <span class="font-regular">{{ KIND_LABEL[kind].one }}</span>
        </div>
      </AppCard>
      <AppCard v-for="kind in partnerOnly" :key="kind" :to="`/manage/new/${kind}?partner=${org!.id}`" interactive>
        <div class="flex items-center gap-4">
          <span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-foreground/[0.06]">
            <Icon :name="`lucide:${KIND_LABEL[kind].icon}`" class="size-5" />
          </span>
          <span class="flex flex-col">
            <span class="font-regular">{{ KIND_LABEL[kind].one }}</span>
            <span class="text-sm text-ink-muted">
              For {{ org!.name }}
              <template v-if="(me?.partners.length ?? 0) > 1">(you can change it)</template>
            </span>
          </span>
        </div>
      </AppCard>
    </div>
  </div>
</template>
