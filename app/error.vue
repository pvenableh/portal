<script setup lang="ts">
import type { NuxtError } from '#app'

/**
 * The site's error page (404 and anything else that escapes a page). It sits in the default layout so the header,
 * footer and phone toolbar stay; the 404 offers the ways back that answer most lost visits.
 */
const props = defineProps<{ error: NuxtError }>()
const notFound = computed(() => props.error.statusCode === 404)
const title = computed(() => (notFound.value ? 'We couldn’t find that page' : 'Something went wrong'))
const message = computed(() =>
  notFound.value
    ? props.error.statusMessage && !/^Page not found/i.test(props.error.statusMessage)
      ? `${props.error.statusMessage}. It may have moved, or the link may be old.`
      : 'It may have moved, or the link may be old.'
    : 'Please try again in a moment. If it keeps happening, let us know.',
)
useHead({ titleTemplate: '%s', title: () => `${title.value} | SO-TIER` })
useSeoMeta({ robots: 'noindex, nofollow' })
const home = () => clearError({ redirect: '/' })
</script>

<template>
  <NuxtLayout>
    <section
      class="relative isolate flex min-h-[70dvh] flex-col items-center justify-center bg-brand-navy px-6 pt-[calc(var(--header-h)+var(--safe-top)+2rem)] pb-16 text-center text-white"
    >
      <div
        class="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style="background: radial-gradient(60% 90% at 85% 0%, rgb(0 255 255 / 0.28), transparent 70%)"
        aria-hidden="true"
      />
      <p class="eyebrow text-brand-aqua">{{ error.statusCode }}</p>
      <h1 class="mt-3 max-w-2xl font-light text-[clamp(2rem,6vw,3.5rem)] leading-tight">{{ title }}</h1>
      <p class="mt-4 max-w-md text-white/80">{{ message }}</p>
      <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
        <AppButton variant="brand" size="lg" @click="home">Go to the home page</AppButton>
        <AppButton
          to="/partners"
          variant="outline"
          size="lg"
          class="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
          @click="clearError()"
        >
          Find a partner
        </AppButton>
        <AppButton
          to="/search"
          variant="outline"
          size="lg"
          class="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
          @click="clearError()"
        >
          Search the site
        </AppButton>
      </div>
    </section>
  </NuxtLayout>
</template>
