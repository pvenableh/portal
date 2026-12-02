<script setup lang="ts">
/** Share links for an episode: the device's share sheet when there is one, copy link, and plain links to the big networks. */
const props = defineProps<{ url: string; title: string }>()

const canShare = ref(false)
const copied = ref(false)
onMounted(() => (canShare.value = typeof navigator.share === 'function'))

const encoded = computed(() => ({ u: encodeURIComponent(props.url), t: encodeURIComponent(props.title) }))
const links = computed(() => [
  { label: 'Email', icon: 'mail', href: `mailto:?subject=${encoded.value.t}&body=${encoded.value.u}` },
  {
    label: 'LinkedIn',
    icon: 'linkedin',
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded.value.u}`,
  },
  { label: 'Facebook', icon: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encoded.value.u}` },
])

async function share() {
  try {
    await navigator.share({ title: props.title, url: props.url })
  } catch {
    /* dismissed */
  }
}
async function copy() {
  try {
    await navigator.clipboard.writeText(props.url)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    window.prompt('Copy this link', props.url)
  }
}
const cls =
  'ios-press inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-ink shadow-[inset_0_0_0_1px_var(--glass-border)] hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Share this episode">
    <button v-if="canShare" type="button" :class="cls" @click="share">
      <Icon name="lucide:share" class="size-4" />
      Share
    </button>
    <button type="button" :class="cls" @click="copy">
      <Icon :name="copied ? 'lucide:check' : 'lucide:link'" class="size-4" />
      <span aria-live="polite">{{ copied ? 'Link copied' : 'Copy link' }}</span>
    </button>
    <a v-for="l in links" :key="l.label" :href="l.href" :class="cls" target="_blank" rel="noopener">
      <Icon :name="`lucide:${l.icon}`" class="size-4" />
      {{ l.label }}
    </a>
  </div>
</template>
