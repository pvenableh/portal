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
  </header>
</template>
<style>
@reference "~/assets/css/main.css";

.header {
  height: 70px;
  position: fixed;
  /* max-width: 1600px; */

  z-index: 30;
  /* background: linear-gradient(to right, #ffffff 20%, #f5f5f5 50%, #ffffff 80%); */

  @media (min-width: 64rem) {
    position: relative;
    background: var(--white);
    height: 80px;
    width: 100%;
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
    box-shadow:
      2px 2px 10px rgba(0, 0, 0, 0.15),
      -2px -2px 10px rgba(0, 0, 0, 0.15);

    @media (min-width: 40rem) {
      transform: scale(1);
    }

    @media (min-width: 64rem) {
      background: var(--cyan2);
      height: 80px;
    }

    svg {
      width: auto;
      height: 40px;

      @media (min-width: 64rem) {
        height: 50px;
      }
    }
  }

  a:hover {
    @media (min-width: 64rem) {
      letter-spacing: 0.25em;
      transform-origin: center;
      /* transform: scale(0.9); */
    }
  }

  &__nav {
    display: none;

    @media (min-width: 64rem) {
      display: flex;
      margin-left: 20px;
    }

    a,
    label {
      @apply uppercase tracking-wider cursor-pointer;

      @media (min-width: 64rem) {
        font-size: 10px;
        letter-spacing: 0.15em;
      }

      @media (min-width: 80rem) {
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

        @media (min-width: 40rem) {
          width: 40px;
        }
      }
    }
  }

  &__logo {
    @media (min-width: 64rem) {
      margin-right: 20px;
    }

    img {
      height: 30px;
      width: auto;
      margin-top: 8px;

      @media (min-width: 40rem) {
        height: 45px;
      }

      @media (min-width: 48rem) {
      }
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

    @media (min-width: 40rem) {
      left: calc(25% - 40px);
      margin-bottom: 0px;
    }

    @media (min-width: 64rem) {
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

    @media (min-width: 40rem) {
      right: calc(25% - 105px);
      width: 130px;
      margin-bottom: 0px;
    }

    @media (min-width: 64rem) {
      display: flex;
      position: relative;
      right: auto;
      margin-bottom: 0px;
      margin-left: 15px;
    }

    @media (min-width: 80rem) {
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

.header__nav .header__nav-link:nth-of-type(1).router-link-exact-active ~ .header-indicator {
  left: calc(48px + 2rem);

  opacity: 1;
}

.header__nav .header__nav-link:nth-of-type(2).router-link-exact-active ~ .header-indicator {
  left: calc(108px + 4rem);

  opacity: 1;
}

.header__nav .header__nav-link:nth-of-type(3).router-link-exact-active ~ .header-indicator {
  left: calc(267px + 6rem);

  opacity: 1;
}

.header__nav .header__nav-link:nth-of-type(4).router-link-exact-active ~ .header-indicator {
  left: calc(358px + 8rem);

  opacity: 1;
}
</style>
