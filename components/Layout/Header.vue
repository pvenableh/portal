<template>
  <header class="
      flex flex-row
      items-center
      justify-start
      mx-auto
      relative
      z-10
      header
    ">
    <div class="header__logo">

      <IconsPortalLogo />
    </div>
    <div class="relative header__nav">
      <a href="#" class="mr-10 header__nav-link">Discover</a>
      <a href="#" class="mr-10 header__nav-link">Industry</a>
      <a href="#" class="mr-10 header__nav-link">Partners</a>
      <a href="#" class="mr-10 header__nav-link">Projects</a>
      <a href="#" class="mr-10 header__nav-link">Investment</a>
      <nuxt-link to="/events" class="mr-10 header__nav-link">Events</nuxt-link>
      <a href="#" class="header__nav-link">News/Stories</a>
      <!-- <div class="header-indicator">
        <span></span>
      </div> -->
    </div>
    <div class="absolute right-10 site-search">
      <UInput icon="i-heroicons-magnifying-glass-20-solid site-search__input" size="sm" color="white" :trailing="false" name="input" style="border: none;"
        placeholder="Search..." />
    </div>
  </header>
</template>
<script setup>

</script>
<style >
.header {
  height: 80px;
  width: 100%;
  /* max-width: 1600px; */
  background: var(--white);
  z-index: 10;

  .router-link-active,
  .router-link-exact-active {
    border-color: var(--cyan2);
    @apply font-bold border-b-4;
  }
  .site-search {
    &__input {
      input.form-input {
        border-radius: 0px;
      }
    }
  }
  &__logo {
    background: var(--cyan2);

    svg {
      width: auto;
      height: 50px;
      @apply m-4;
    }
  }

  a:hover {
    color: var(--purple);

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
      @apply uppercase tracking-wider pb-1;

      @media (min-width: theme('screens.lg')) {
        font-size: 12px;
        letter-spacing: 0.35em;
      }
    }

    .dropdown {
      margin-top: -5px;

      a {
        @apply uppercase tracking-wider;

        @media (min-width: theme('screens.lg')) {
          font-size: 12px;
          letter-spacing: 0.35em;
        }
      }

      .dropdown-content {
        padding: 8px 0 0px;
        margin-left: -6px;

        li {
          padding: 0 0 0 6px;
          @apply uppercase tracking-wider;

          @media (min-width: theme('screens.lg')) {
            font-size: 12px;
            letter-spacing: 0.35em;
          }

          a {
            padding: 8px 0px 8px;
            @apply uppercase tracking-wider;

            @media (min-width: theme('screens.lg')) {
              font-size: 12px;
              letter-spacing: 0.35em;
            }
          }

          a:hover {
            @media (min-width: theme('screens.lg')) {
              letter-spacing: 0.25em;
              transform-origin: center;
            }
          }
        }

        li:hover {
          background: var(--white);
        }
      }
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
}</style>
