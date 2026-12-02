<script setup lang="ts">
/**
 * RichText: staff-written HTML from Directus (descriptions, articles), given sensible spacing, lists and links, because
 * Tailwind's reset strips them. Content is trusted: staff write it in the Studio and /manage cleans member input.
 */
defineProps<{ html: string }>()
</script>

<template>
  <div class="rich-text" v-html="html" />
</template>

<style>
.rich-text > * + * {
  margin-top: 0.75em;
}
.rich-text ul {
  list-style: disc;
  padding-left: 1.25rem;
}
.rich-text ol {
  list-style: decimal;
  padding-left: 1.25rem;
}
.rich-text a {
  color: var(--accent-ink, inherit);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.rich-text h1,
.rich-text h2,
.rich-text h3,
.rich-text h4 {
  font-weight: 700;
  line-height: 1.25;
}
.rich-text img {
  max-width: 100%;
  height: auto;
}
.rich-text strong,
.rich-text b {
  font-weight: 700;
}
</style>
