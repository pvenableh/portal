<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): renders short, then grows when its "data" arrives (a lazy fetch).
useSeoMeta({ title: 'Lab: Submit', robots: 'noindex, nofollow' })
const rows = ref(1)
onMounted(() => setTimeout(() => (rows.value = 18), 900))
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="submit">
    <ManageTitle title="Submit" :help="guideLabHelp('submit-event')">Grows after it loads.</ManageTitle>
    <ul class="ios-group divide-y divide-border">
      <li v-for="n in rows" :key="n" class="px-4 py-5">{{ rows === 1 ? 'Loading…' : `Submit row ${n}` }}</li>
    </ul>
  </ManagePage>
</template>
