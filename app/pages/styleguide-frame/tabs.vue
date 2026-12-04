<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): a segmented control below a first screen of rows switches the list under it
// between short and tall (local state, like the organization page's sections).
useSeoMeta({ title: 'Lab: Tabs', robots: 'noindex, nofollow' })
const tab = ref('short')
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="tabs">
    <ManageTitle title="Tabs" :help="guideLabHelp('organization-page')">Changes height in place.</ManageTitle>
    <ul class="ios-group divide-y divide-border">
      <li v-for="n in 12" :key="n" class="px-4 py-5">Intro row {{ n }}</li>
    </ul>
    <AppSegmented
      v-model="tab"
      data-lab-tabs
      label="List"
      :options="[
        { value: 'short', label: 'Short' },
        { value: 'tall', label: 'Tall' },
      ]"
    />
    <ul class="ios-group divide-y divide-border" data-lab-content>
      <li v-for="n in tab === 'tall' ? 25 : 2" :key="n" class="px-4 py-5">Tabs row {{ n }}</li>
    </ul>
  </ManagePage>
</template>
