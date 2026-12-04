<script setup lang="ts">
// Lab page (see pages/styleguide-frame.vue): several screens tall, and its setup waits, as a page awaiting useFetch does.
useSeoMeta({ title: 'Lab: Review', robots: 'noindex, nofollow' })
if (import.meta.client) await new Promise((resolve) => setTimeout(resolve, 150))
</script>

<template>
  <ManagePage class="flex flex-col gap-6" data-lab-page="review">
    <ManageTitle title="Review" :help="guideLabHelp('review-queue')">A tall page.</ManageTitle>
    <ul class="ios-group divide-y divide-border">
      <li v-for="n in 30" :key="n" class="px-4 py-5">Review row {{ n }}</li>
    </ul>
  </ManagePage>
</template>
