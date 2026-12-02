<script setup lang="ts">
/**
 * The one <audio> element for the whole Rebuilding So-Tier section (mounted by pages/rebuilding-so-tier.vue). It has
 * no source until someone presses play, and `preload="none"` keeps it from fetching anything on its own. Controls live
 * in PodcastPlayer and PodcastMiniPlayer, which drive it through usePodcastPlayer().
 */
const player = usePodcastPlayer()
const el = ref<HTMLAudioElement | null>(null)

onMounted(() => player.attach(el.value))
onBeforeUnmount(() => {
  el.value?.pause()
  player.attach(null)
})
</script>

<template>
  <audio
    ref="el"
    preload="none"
    class="hidden"
    @loadedmetadata="player.onMetadata"
    @timeupdate="player.onTime"
    @play="player.onPlayState(true)"
    @pause="player.onPlayState(false)"
    @ended="player.onEnded"
    @error="player.failed.value = true"
  />
</template>
