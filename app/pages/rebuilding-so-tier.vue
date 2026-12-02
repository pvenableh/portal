<script setup lang="ts">
// The layout page of the Rebuilding So-Tier section: its child pages (the story, the episode list, one episode) render
// in <NuxtPage />, and the section's audio lives out here so it keeps playing as the visitor moves between them. It
// stops when they leave the section. See usePodcastPlayer().
</script>

<template>
  <div>
    <NuxtPage />
    <ClientOnly>
      <PodcastAudioHost />
      <PodcastMiniPlayer />
    </ClientOnly>
  </div>
</template>
