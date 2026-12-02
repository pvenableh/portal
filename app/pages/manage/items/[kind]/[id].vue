<script setup lang="ts">
// /manage/items/<kind>/<id>: edit one submission, with its status and the notes staff sent back.
import { toast } from 'vue-sonner'
import { KIND_LABEL, isManageKind, type ManageKind } from '#shared/utils/manage'
import type { ManageItem, ManageSaved } from '#shared/types/manage'

definePageMeta({ layout: 'manage', validate: (route) => isManageKind(route.params.kind) })

const route = useRoute()
const kind = computed(() => route.params.kind as ManageKind)
const { me } = await useManage()
const {
  data: item,
  error,
  refresh,
} = await useFetch<ManageItem>(() => `/api/manage/items/${route.params.kind}/${route.params.id}`, {
  key: `manage-item-${route.params.kind}-${route.params.id}`,
})
useSeoMeta({ title: () => item.value?.title ?? KIND_LABEL[kind.value].one, robots: 'noindex' })
const formKey = ref(0)
const back = computed(() =>
  item.value && !item.value.mine && item.value.partner ? `/manage/partner/${item.value.partner}` : '/manage',
)

async function saved(res: ManageSaved) {
  toast.success(
    res.status === 'in_review'
      ? 'Sent for review.'
      : res.status === 'draft'
        ? 'Saved as a draft.'
        : 'Withdrawn. It’s no longer on the site or in review.',
  )
  await Promise.all([refresh(), refreshNuxtData('manage-mine')])
  formKey.value++
}
</script>

<template>
  <div>
    <template v-if="item">
      <ManageHeading :eyebrow="KIND_LABEL[item.kind].one" :title="item.title" :back="back">
        <span class="inline-flex flex-wrap items-center gap-2">
          <ManageStatus :status="item.status" />
          <span v-if="item.status === 'in_review'">Waiting for SO-TIER staff. You can still change it.</span>
          <span v-else-if="item.status === 'published'">Live on so-tier.com.</span>
          <span v-else-if="item.status === 'draft'">
            Only you
            <template v-if="item.partner">and your organization’s people</template>
            can see this.
          </span>
        </span>
      </ManageHeading>
      <div class="grid gap-8 xl:grid-cols-[1fr_18rem]">
        <ManageItemForm
          :key="formKey"
          :kind="item.kind"
          :item-id="item.id"
          :initial="item.values"
          :status="item.status"
          :partners="me?.partners ?? []"
          @saved="saved"
        />
        <aside class="flex flex-col gap-3 xl:sticky xl:top-10 xl:self-start" aria-labelledby="history-h">
          <h2 id="history-h" class="eyebrow text-ink-muted">Review</h2>
          <div class="ios-group p-4">
            <ManageHistory :entries="item.history" :highlight-return="item.status === 'draft'" />
          </div>
        </aside>
      </div>
    </template>
    <div v-else class="ios-group">
      <AppEmpty
        icon="file-question"
        title="We couldn’t open that"
        :description="error?.statusCode === 404 ? 'It doesn’t exist, or it isn’t yours to edit.' : 'Please try again.'"
      >
        <AppButton to="/manage">Back to your workspace</AppButton>
      </AppEmpty>
    </div>
  </div>
</template>
