<script setup lang="ts">
// /manage/new/<kind>?partner=<id>: a new submission. After saving, it opens as an edit page.
import { toast } from 'vue-sonner'
import { KIND_LABEL, MEMBER_KINDS, isManageKind, type ManageKind } from '#shared/utils/manage'
import type { ManageSaved } from '#shared/types/manage'

definePageMeta({ layout: 'manage', validate: (route) => isManageKind(route.params.kind) })

const route = useRoute()
const kind = computed(() => route.params.kind as ManageKind)
const { me } = await useManage()
const partnerQuery = Number(route.query.partner)
const partner = me.value?.partners.some((p) => p.id === partnerQuery) ? partnerQuery : null
const allowed = computed(() => MEMBER_KINDS.includes(kind.value) || (me.value?.partners.length ?? 0) > 0)
useSeoMeta({ title: () => `New ${KIND_LABEL[kind.value].one.toLowerCase()}`, robots: 'noindex' })

async function saved(res: ManageSaved) {
  toast.success(res.status === 'in_review' ? 'Sent for review. We’ll let you know.' : 'Draft saved.')
  await refreshNuxtData('manage-mine')
  await navigateTo(`/manage/items/${kind.value}/${res.id}`, { replace: true })
}
</script>

<template>
  <div>
    <ManageHeading
      :eyebrow="`New ${KIND_LABEL[kind].one.toLowerCase()}`"
      :title="`Submit ${KIND_LABEL[kind].one.toLowerCase()}`"
      back="/manage/new"
    >
      Fields with * are needed. You can save a draft and come back.
    </ManageHeading>
    <ManageItemForm v-if="allowed" :kind="kind" :partner="partner" :partners="me?.partners ?? []" @saved="saved" />
    <div v-else class="ios-group">
      <AppEmpty
        icon="lock"
        title="For partner organizations"
        description="Stories and opportunities are added by a partner’s people. Ask SO-TIER staff to link your account to your organization."
      />
    </div>
  </div>
</template>
