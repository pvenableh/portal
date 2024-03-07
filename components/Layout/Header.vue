<template>
  <header class="flex flex-row items-center justify-center lg:justify-start mx-auto relative z-10 header">
    <nuxt-link to="/" class="header__logo">
      <IconsPortalLogo />

    </nuxt-link>
    <div class="header__line"></div>
    <div class="relative header__nav">
      <nuxt-link to="/discover-southern-tier" class="mr-10 header__nav-link">Discover</nuxt-link>
      <nuxt-link to="/industries" class="mr-10 header__nav-link">Industry</nuxt-link>
      <nuxt-link to="/partners" class="mr-10 header__nav-link">Partners</nuxt-link>
      <nuxt-link to="/public-investments" class="mr-10 header__nav-link">Public Investments</nuxt-link>
      <nuxt-link to="/development-opportunities" class="mr-10 header__nav-link">Development Opportunities</nuxt-link>
      <nuxt-link to="/events" class="mr-10 header__nav-link">Events</nuxt-link>
      <nuxt-link to="/news-stories" class="header__nav-link">News/Stories</nuxt-link>
      <!-- <div class="header-indicator">
       <span></span>
      </div>  -->
    </div>
    <div class="absolute right-10 rounded-0 site-search hidden">
      <UInput icon="i-heroicons-magnifying-glass-20-solid site-search__input" size="sm" color="white" :trailing="false"
        name="input" style="border: none" placeholder="Search..." />
    </div>
  </header>
</template>
<script setup></script>
<style>
.header {
  height: 70px;
  position: fixed;
  /* max-width: 1600px; */

  z-index: 30;
  /* background: linear-gradient(to right, #ffffff 20%, #f5f5f5 50%, #ffffff 80%); */

  @media (min-width: theme('screens.lg')) {
    position: relative;
    background: var(--white);
    height: 80px;
    width: 100%;
  }

  .site-search {
    &__input {
      input.form-input {
        border-radius: 0px;
      }
    }
  }

  &__line {
    width: 70%;
    height: 4px;
    /* background-color: var(--white); */
    background: linear-gradient(to right, rgba(255, 255, 255, 0) 0%, #ffffff 50%, rgba(255, 255, 255, 0) 100%);
    @apply absolute mt-[4px] hidden;

  }

  &__logo {

    height: 70px;

    @apply flex items-center justify-center px-4;
    background: var(--cyan2);
    box-shadow: 2px 2px 10px rgba(0, 0, 0, 0.15), -2px -2px 10px rgba(0, 0, 0, 0.15);

    @media (min-width: theme('screens.sm')) {
      transform: scale(1);
    }

    @media (min-width: theme('screens.lg')) {
      background: var(--cyan2);
      height: 80px;
    }

    svg {
      width: auto;
      height: 40px;

      @media (min-width: theme('screens.lg')) {
        height: 50px;
      }
    }


  }

  a:hover {
    @media (min-width: theme('screens.lg')) {
      letter-spacing: 0.25em;
      transform-origin: center;
      /* transform: scale(0.9); */
    }
  }

  &__nav {
    display: none;

    @media (min-width: theme('screens.lg')) {
      display: flex;
      margin-left: 20px;
    }

    a,
    label {
      @apply uppercase tracking-wider cursor-pointer;

      @media (min-width: theme('screens.lg')) {
        font-size: 10px;
        letter-spacing: 0.15em;
      }

      @media (min-width: theme('screens.xl')) {
        letter-spacing: 0.35em;
      }
    }

    .router-link-active,
    .router-link-exact-active {
      border-color: var(--cyan2);
      color: var(--navy);
      @apply font-bold relative;
    }

    .router-link-active::after,
    .router-link-exact-active::after {
      content: '';
      position: absolute;
      bottom: -6px;
      height: 4px;
      width: 100%;
      left: 0px;
      background: var(--cyan2);
    }

    .header-indicator {
      z-index: 10;
      position: absolute;
      top: 0px;
      left: -20%;
      height: 2px;
      width: 40px;
      top: -8px;
      opacity: 0;
      transition: 0.25s var(--curve);
      @apply flex items-center justify-center;

      span {
        display: block;
        width: 40px;
        height: 2px;
        background: var(--purple);

        @media (min-width: theme('screens.sm')) {
          width: 40px;
        }
      }
    }
  }

  &__logo {
    @media (min-width: theme('screens.lg')) {
      margin-right: 20px;
    }

    img {
      height: 30px;
      width: auto;
      margin-top: 8px;

      @media (min-width: theme('screens.sm')) {
        height: 45px;
      }

      @media (min-width: theme('screens.md')) {}
    }

    h1 {
      font-size: 12px;
      letter-spacing: 0.4em;
    }
  }

  .mobile-search-btn {
    left: 5%;
    margin-bottom: 10px;
    width: 30px;
    @apply flex items-center justify-between flex-row;

    @media (min-width: theme('screens.sm')) {
      left: calc(25% - 40px);
      margin-bottom: 0px;
    }

    @media (min-width: theme('screens.lg')) {
      display: none;
    }

    svg {
      height: 22px;
      width: auto;
      stroke: rgba(55, 55, 55, 0.55) !important;
    }
  }

  &__controls {
    position: absolute;
    right: 5%;
    margin-bottom: 10px;

    width: 70px;
    @apply flex items-center justify-between flex-row;

    @media (min-width: theme('screens.sm')) {
      right: calc(25% - 105px);
      width: 130px;
      margin-bottom: 0px;
    }

    @media (min-width: theme('screens.lg')) {
      display: flex;
      position: relative;
      right: auto;
      margin-bottom: 0px;
      margin-left: 15px;
    }

    @media (min-width: theme('screens.xl')) {
      margin-left: 10%;
    }

    .logout-icon {
      svg {
        height: 18px;
        width: auto;
      }
    }

    a,
    label {
      svg {
        height: 20px;
        width: auto;

        path {
          fill: rgba(55, 55, 55, 0.55) !important;
        }
      }

      .heart-icon {
        height: 18px;
      }

      .search-icon {
        path {
          stroke: rgba(55, 55, 55, 0.55);
          fill: none !important;
        }
      }
    }
  }
}

.header__nav .header__nav-link:nth-of-type(1).router-link-exact-active~.header-indicator {
  left: calc(48px + 2rem);

  opacity: 1;
}

.header__nav .header__nav-link:nth-of-type(2).router-link-exact-active~.header-indicator {
  left: calc(108px + 4rem);

  opacity: 1;
}

.header__nav .header__nav-link:nth-of-type(3).router-link-exact-active~.header-indicator {
  left: calc(267px + 6rem);

  opacity: 1;
}

.header__nav .header__nav-link:nth-of-type(4).router-link-exact-active~.header-indicator {
  left: calc(358px + 8rem);

  opacity: 1;
}
</style>
