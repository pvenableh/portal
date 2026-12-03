<script setup lang="ts">
/**
 * The parent of every page in pages/manage/: the workspace frame (ManageFrame, with ManageNav) rendered once, and the
 * nested <NuxtPage> in its content column. Between two /manage pages this page stays (its key is always `/manage`), so
 * only the nested page slides; into or out of /manage the whole page slides as everywhere else (plugins/page-slide).
 * A child page drops the navigation with `definePageMeta({ manageNav: false })` (the invitation page).
 */
const route = useRoute()
const nav = computed(() => route.meta.manageNav !== false)
</script>

<template>
  <ManageFrame :nav="nav">
    <NuxtPage />
  </ManageFrame>
</template>
