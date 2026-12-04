<script setup lang="ts">
/**
 * ManageGuideText: a guide's inline text, with `**label**` (a control's name) as <strong>. Text only: no v-html, no
 * markdown. Used by ManageGuide.
 *   <ManageGuideText text="Tap **Send for review**." />
 */
import { inlineParts } from '#shared/guides'

const props = defineProps<{ text: string }>()
const parts = computed(() => inlineParts(props.text))
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <strong v-if="part.strong" class="font-bold text-foreground">{{ part.text }}</strong>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
