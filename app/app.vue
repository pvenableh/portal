<template>
  <div>
    <NuxtLayout>
      <NuxtLoadingIndicator color="repeating-linear-gradient(to right,#00ffff 0%, #e8fc00 100%)" />
      <NuxtPage />
    </NuxtLayout>
    <Toaster position="top-center" />
  </div>
</template>

<script setup lang="ts">
import { Toaster } from '~/components/ui/sonner'
</script>
