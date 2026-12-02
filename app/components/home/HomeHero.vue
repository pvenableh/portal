<script setup lang="ts">
/**
 * HomeHero: the opening question, the search field and the regional map. Runs under the fixed glass header (the top
 * padding clears it) over the SO-TIER intro photo with a navy scrim. The map artwork and "8 Counties. 1 Region." are the
 * brand's own; the counties keep their slow pulse unless the visitor prefers reduced motion.
 */
// The photo is an <img> (not a CSS background) so the browser finds it early and picks a size for the screen.
const photo = '387825b1-f1d4-41d9-aca5-66eff7a8da61'
</script>

<template>
  <header
    class="home-hero relative isolate w-full overflow-hidden bg-brand-navy px-4 pt-[calc(var(--header-h)+var(--safe-top)+2rem)] pb-14 text-white md:px-8 md:pb-20"
  >
    <NuxtImg
      :src="photo"
      alt=""
      sizes="100vw"
      width="1600"
      height="900"
      format="webp"
      quality="70"
      fetchpriority="high"
      class="absolute inset-0 -z-20 size-full object-cover object-center"
    />
    <div
      class="absolute inset-0 -z-10 bg-gradient-to-b from-brand-navy/85 via-brand-navy/65 to-brand-navy/90"
      aria-hidden="true"
    />
    <div
      class="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14"
    >
      <div>
        <IconsPortalLogo class="home-hero__logo mb-6" />
        <p class="eyebrow text-brand-aqua">The official gateway to all things Southern Tier</p>
        <h1 class="mt-3 mb-6 font-light text-[clamp(2.1rem,6.5vw,4rem)] leading-[1.05]">
          How can we help you explore the Southern Tier?
        </h1>
        <HomeSearch />
        <p class="mt-8 font-bold">It’s SO Exciting. It’s SO-TIER.</p>
      </div>
      <div class="home-hero__map mx-auto hidden w-full max-w-md lg:block">
        <IconsNewYork />
        <p class="mt-3 text-center font-bold tracking-wide uppercase">
          <span class="text-brand-aqua">8 Counties.</span>
          1 Region.
        </p>
      </div>
    </div>
  </header>
</template>

<style>
.home-hero__logo {
  width: auto;
  height: 4.25rem;
}
.home-hero__logo .cls-2 {
  fill: var(--cyan2);
}
.home-hero__logo .cls-3 {
  fill: var(--white);
}
.home-hero__map .new-york-state .cls-2 {
  opacity: 0.4;
}
.home-hero__map .new-york-state .cls-1 {
  stroke: var(--navy);
  fill: var(--cyan2);
  transition: all 0.3s var(--curve);
  transform-origin: center;
  animation: home-county-pulse 7s infinite;
}
.home-hero__map .new-york-state .cls-1:hover {
  fill: var(--red);
  transform: scale(1.03);
}
.home-hero__map #tompkins {
  animation-delay: 0s;
}
.home-hero__map #tioga {
  animation-delay: 0.5s;
}
.home-hero__map #cortland {
  animation-delay: 1s;
}
.home-hero__map #broome {
  animation-delay: 1.5s;
}
.home-hero__map #chenango {
  animation-delay: 2s;
}
.home-hero__map #delaware {
  animation-delay: 2.5s;
}
.home-hero__map #otsego {
  animation-delay: 3s;
}
.home-hero__map #schoharie {
  animation-delay: 3.5s;
}

@keyframes home-county-pulse {
  0%,
  100% {
    opacity: 0.75;
    transform: scale(1);
    fill: var(--cyan2);
  }
  50% {
    opacity: 1;
    transform: scale(1.02);
    fill: var(--navy);
  }
}
@media (prefers-reduced-motion: reduce) {
  .home-hero__map .new-york-state .cls-1 {
    animation: none;
  }
}
</style>
