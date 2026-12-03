<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): a segmented control switches between a short and a tall list.
useSeoMeta({ title: 'Lab: Tabs', robots: 'noindex, nofollow' })
const tab = ref('short')
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="tabs">
    <ManageTitle title="Tabs">Changes height in place.</ManageTitle>
    <AppSegmented
      v-model="tab"
      label="List"
      :options="[
        { value: 'short', label: 'Short' },
        { value: 'tall', label: 'Tall' },
      ]"
    />
    <ul class="ios-group divide-y divide-border">
      <li v-for="n in tab === 'tall' ? 25 : 2" :key="n" class="px-4 py-5">Tabs row {{ n }}</li>
    </ul>
  </ManagePage>
</template>
