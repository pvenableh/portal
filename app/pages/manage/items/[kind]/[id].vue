<script setup lang="ts">
// /manage/items/<kind>/<id>: edit one submission, with its status and the notes staff sent back. An event a connection
// imported is shown read-only instead (ManageImportedItem): it is edited where it came from.
import { toast } from 'vue-sonner'
import { KIND_LABEL, isManageKind, type ManageKind } from '#shared/utils/manage'
import type { ManageItem, ManageSaved } from '#shared/types/manage'

definePageMeta({ validate: (route) => isManageKind(route.params.kind) })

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

// A save refused because the event is imported (409, reason 'imported'): reload, and the read-only view takes over.
async function becameImported() {
  await refresh()
  toast.info(
    `This event is managed in ${item.value?.importedFrom?.name ?? 'another calendar'}. Edit it there; the next sync brings the change in.`,
  )
}
</script>

<template>
  <ManagePage>
    <template v-if="item">
      <ManageTitle :title="item.title" :back="back">
        <span class="inline-flex flex-wrap items-center gap-2">
          <ManageStatus :status="item.status" />
          <span v-if="item.imported && item.status === 'in_review'">Waiting for SO-TIER staff.</span>
          <span v-else-if="item.status === 'in_review'">Waiting for SO-TIER staff. You can still change it.</span>
          <span v-else-if="item.status === 'published'">Live on so-tier.com.</span>
          <span v-else-if="item.status === 'draft'">
            Only you
            <template v-if="item.partner">and your organization’s people</template>
            can see this.
          </span>
        </span>
      </ManageTitle>
      <div class="grid gap-8 xl:grid-cols-[1fr_18rem]">
        <ManageImportedItem
          v-if="item.imported"
          :kind="item.kind"
          :values="item.values"
          :source="item.importedFrom"
        />
        <ManageItemForm
          v-else
          :key="formKey"
          :kind="item.kind"
          :item-id="item.id"
          :initial="item.values"
          :status="item.status"
          :partners="me?.partners ?? []"
          @saved="saved"
          @imported="becameImported"
        />
        <aside class="flex flex-col gap-3 xl:sticky xl:top-10 xl:self-start" aria-labelledby="history-h">
          <h2 id="history-h" class="eyebrow text-ink-muted">Review</h2>
          <div class="card-surface p-4">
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
        <AppButton to="/manage">Back to Manage</AppButton>
      </AppEmpty>
    </div>
  </ManagePage>
</template>
