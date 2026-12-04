<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): a tall page at the end of the strip (off screen on a phone).
useSeoMeta({ title: 'Lab: Settings', robots: 'noindex, nofollow' })
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="settings">
    <ManageTitle title="Settings" :help="guideLabHelp('your-profile')">The last entry.</ManageTitle>
    <ul class="ios-group divide-y divide-border">
      <li v-for="n in 24" :key="n" class="px-4 py-5">Settings row {{ n }}</li>
    </ul>
  </ManagePage>
</template>
