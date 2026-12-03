<script setup lang="ts">
/**
 * ManageNewButton: the overview's one primary action. Opens a sheet (a dialog from md) with the kinds this person may
 * submit (ManageKindPicker). /manage/new shows the same list as a page, for direct links.
 *
 *   <ManageNewButton :org="org" :switchable="(me?.partners.length ?? 0) > 1" />
 */
const props = defineProps<{ org: { id: number; name: string } | null; switchable?: boolean }>()
const open = ref(false)
</script>

<template>
  <AppButton variant="brand" size="default" class="min-h-11 px-5" aria-haspopup="dialog" @click="open = true">
    <Icon name="lucide:plus" class="size-4" />
    New
  </AppButton>
  <AppSheet
    v-model:open="open"
    title="New"
    description="Saved as a draft until you send it for review."
    :detents="[0.7, 0.92]"
  >
    <ManageKindPicker :org="props.org" :switchable="props.switchable" class="mb-2" @pick="open = false" />
  </AppSheet>
</template>
