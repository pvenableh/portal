<script setup lang="ts">
// /manage/help: every guide this person may read (shared/guides), grouped by topic, with a filter. Nothing is fetched:
// the guides live in the repo, and the roles come from useManage.
import { guideReader, guidesFor } from '#shared/guides'

useSeoMeta({ title: 'Help', robots: 'noindex' })

const { me, org } = await useManage()
const guides = computed(() => guidesFor(guideReader(me.value, org.value)))
</script>

<template>
  <ManagePage>
    <ManageTitle title="Help">Short guides to everything you can do in Manage.</ManageTitle>
    <ManageHelpIndex :guides="guides" />
  </ManagePage>
</template>
