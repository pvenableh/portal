<script setup lang="ts">
// /manage/new: choose what to submit (the overview's New sheet, as a page for direct links). Partner-only kinds appear
// for people who act for an organization.
useSeoMeta({ title: 'Submit', robots: 'noindex' })

const { me, org } = await useManage()
</script>

<template>
  <ManagePage>
    <ManageTitle title="What would you like to share?" back="/manage">
      Everything is saved as a draft until you send it for review. SO-TIER staff publish it, or send it back with a
      note.
    </ManageTitle>
    <ManageKindPicker :org="org" :switchable="(me?.partners.length ?? 0) > 1" class="max-w-2xl" />
  </ManagePage>
</template>
