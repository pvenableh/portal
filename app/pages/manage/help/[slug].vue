<script setup lang="ts">
// /manage/help/<slug>: one guide (shared/guides), its Related guides and a next step to the page it is about. An unknown
// slug, a stub, or a guide this person may not read is a 404.
import { canRead, guide, guideReader } from '#shared/guides'

const route = useRoute()
const { me, org } = await useManage()
const who = computed(() => guideReader(me.value, org.value))
const g = guide(String(route.params.slug))
if (!g || !canRead(g, who.value)) throw createError({ statusCode: 404, statusMessage: 'Guide not found', fatal: true })

useSeoMeta({ title: `${g.title} · Help`, robots: 'noindex' })
</script>

<template>
  <ManagePage>
    <ManageTitle :title="g!.title" back="/manage/help">{{ g!.summary }} {{ g!.minutes }} min read.</ManageTitle>
    <ManageGuideBody :guide="g!" :who="who" />
  </ManagePage>
</template>
