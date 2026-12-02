<template>
  <div id="mobile-toolbar" class="mobile-toolbar flex flex-row items-center justify-center">
    <nuxt-link to="/">
      <UIcon name="i-heroicons-home-modern-solid" />
      <h5>Home</h5>
    </nuxt-link>
    <nuxt-link to="/discover-southern-tier">
      <UIcon name="i-heroicons-map-solid" />
      <h5>Discover</h5>
    </nuxt-link>
    <nuxt-link to="/news-stories">
      <UIcon name="i-heroicons-newspaper-solid" />
      <h5>News</h5>
    </nuxt-link>
    <nuxt-link to="/industries">
      <UIcon name="i-heroicons-chart-bar-solid" />
      <h5>Indusrtries</h5>
    </nuxt-link>
    <LayoutNavButton />
    <div class="indicator">
      <span></span>
    </div>
  </div>
</template>
<script setup></script>
<style scoped>
.mobile-toolbar {
  position: fixed;
  bottom: 0px;
  left: 0px;
  width: 100%;
  height: 56px;
  background: rgba(255, 255, 255, 0.75);
  border-top: solid 1px rgba(145, 145, 145, 0.05);
  padding-right: 20%;
  overflow: hidden;
  box-shadow: -1px 2px 12px rgba(0, 0, 0, 0.05);
  z-index: 20;
  backdrop-filter: blur(10px);

  @media (min-width: theme('screens.lg')) {
    display: none;
  }

  a {
    width: 25%;
    height: 30px;
    color: var(--navy);
    border-right: thin solid rgba(145, 145, 145, 0.25);

    @apply relative flex flex-col items-center justify-center;

    svg {
      height: 20px;
      width: auto;
      margin-top: 2px;
      transition: 0.25s var(--curve);

      path {
        fill: var(--grey) !important;
        transition: 0.25s var(--curve);
      }
    }

    h5 {
      font-size: 6px;
      margin-top: 2px;
      @apply uppercase tracking-wider;
    }
  }

  a.router-link-exact-active {
    color: var(--cyan2);

    svg {
      path {
        fill: var(--cyan2) !important;
      }
    }
  }

  .indicator {
    z-index: 10;
    position: absolute;
    top: 0px;
    left: -20%;
    height: 2px;
    width: 20%;
    top: -2px;
    opacity: 0;
    transition: 0.25s var(--curve);
    @apply flex items-center justify-center;

    span {
      display: block;
      width: 40px;
      height: 2px;
      background: var(--cyan2);

      @media (min-width: theme('screens.sm')) {
        width: 60px;
      }
    }
  }
}

.mobile-toolbar a:nth-of-type(1).router-link-exact-active~.indicator {
  left: 0%;
  top: 0px;
  opacity: 1;
}

.mobile-toolbar a:nth-of-type(2).router-link-exact-active~.indicator {
  left: 20%;
  top: 0px;
  opacity: 1;
}

.mobile-toolbar a:nth-of-type(3).router-link-exact-active~.indicator {
  left: 40%;
  top: 0px;
  opacity: 1;
}

.mobile-toolbar a:nth-of-type(4).router-link-exact-active~.indicator {
  left: 60%;
  top: 0px;
  opacity: 1;
}
</style>
