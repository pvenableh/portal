<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): short, shorter than the window.
useSeoMeta({ title: 'Lab: Overview', robots: 'noindex, nofollow' })
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="overview">
    <ManageTitle title="Overview">A short page.</ManageTitle>
    <div class="ios-group p-4">One row.</div>
  </ManagePage>
</template>
