<script setup lang="ts">
/** "Submit your podcast": partners and members add an episode from /manage; staff review it before it is public. */
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
</script>

<template>
  <div class="card-surface flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
    <div class="max-w-xl">
      <h3 class="text-lg font-bold text-ink">Have a podcast of your own?</h3>
      <p class="mt-1 text-sm text-ink-muted">
        Partners and members can submit an episode (an MP3, or a YouTube or Spotify link, with a transcript). SO-TIER
        staff review every submission before it is published{{
          compact ? '.' : ', and it appears here with credit to your organization.'
        }}
      </p>
    </div>
    <AppButton variant="brand" to="/manage/new/podcast" class="shrink-0 self-start md:self-auto">
      Submit your podcast
    </AppButton>
  </div>
</template>
