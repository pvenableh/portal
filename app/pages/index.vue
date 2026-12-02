<script setup lang="ts">
import type { Project } from '#shared/directus/schema'

const assetUrl = useAssetUrl()
const { data: projects } = await useFetch<Project[]>('/api/projects', { query: { limit: 3 }, default: () => [] })

const introImage = `url(${assetUrl('387825b1-f1d4-41d9-aca5-66eff7a8da61')})`
const growImage = `url(${assetUrl('492d6037-41f9-48f6-a7e9-b64f00141744', 'medium')})`
</script>

<template>
  <div class="relative mb-24 flex flex-col items-center justify-center home">
    <div class="w-full text-white home__intro" :style="{ '--home-intro-image': introImage }">
      <div class="w-full flex items-center flex-col md:flex-row justify-center home__intro-welcome">
        <h1>Welcome to</h1>
        <IconsPortalLogo />
      </div>
      <div class="flex flex-col md:flex-row items-center justify-around">
        <div class="mt-12 md:mt-0 home__intro-caption">
          <h3 class="cyan-txt uppercase tracking-wide font-bold">The official gateway to all things Southern Tier</h3>
          <p class="page-header__caption">
            Discover the region, fun events, find businesses and business tools, view impactful projects, find
            investment opportunities, network, and get inspired.
          </p>
          <h5 class="page-header__closing mt-12 font-bold">It's SO Exciting. It's SO-TIER.</h5>
        </div>
        <div class="home__intro-map">
          <IconsNewYork />
          <h5 class="uppercase tracking-wide font-bold">
            <span class="cyan-txt">8 Counties.</span>
            1 Region.
          </h5>
        </div>
      </div>
    </div>
    <div class="w-full flex items-center justify-center flex-col px-6 home__directory">
      <h2 class="cyan-txt uppercase font-bold tracking-wide w-full text-center lg:text-left">I Want To</h2>
      <nuxt-link to="/discover-southern-tier" class="home__directory-item">
        <h5>
          <span class="font-bold">DISCOVER</span>
          NEW PLACES
        </h5>
        <p>
          Travel through the region with our live map and discover all the region has to offer for fun, action,
          education, and more.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
      <nuxt-link to="/industries" class="home__directory-item">
        <h5>
          <span class="font-bold">FIND</span>
          BUSINESSES
        </h5>
        <p>
          View our industry cluster live map and find the businesses that you are looking for.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
      <nuxt-link to="/partners" class="home__directory-item">
        <h5>
          <span class="font-bold">GROW</span>
          MY BUSINESS
        </h5>
        <p>
          Get to know all the tools, partners, and resources to help your business and project grow in the Southern
          Tier.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
      <nuxt-link to="/public-investments" class="home__directory-item">
        <h5>
          <span class="font-bold">SEE</span>
          GROWTH
        </h5>
        <p>
          View the completed projects in the Southern Tier that are contributing to the growth and success of our
          region.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
      <nuxt-link to="/development-opportunities" class="home__directory-item">
        <h5>
          <span class="font-bold">INVESTMENT</span>
          OPPORTUNITIES
        </h5>
        <p>
          Find the right properties that are available now to relocate/expand your business in the region.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
      <nuxt-link to="/events" class="home__directory-item">
        <h5>
          <span class="font-bold">NETWORK</span>
          AND HAVE FUN
        </h5>
        <p>
          Find business events to help you network and fun events to enjoy and relax throughout the region.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
      <nuxt-link to="/news-stories" class="home__directory-item">
        <h5>
          <span class="font-bold">BE</span>
          INSPIRED
        </h5>
        <p>
          Read about the success stories, industry and project news that are shaping the Southern Tier.
          <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
        </p>
      </nuxt-link>
    </div>
    <div class="w-full grid grid-cols-1 md:grid-cols-3 gap-4 home__callout-one">
      <div class="flex items-center justify-center">
        <CardsCalloutCard
          title="Events"
          text="total of 100 events"
          image="8578cbf0-1766-4a91-a4f7-099d379db6dd"
          :link="{ url: '/events', text: 'View All Events' }"
        />
      </div>
      <div class="flex items-center justify-center">
        <CardsCalloutCard
          title="Businesses"
          text="total of 2100+ businesses"
          image="405e87f3-65b9-476a-948a-a05c6abb75de"
          :link="{ url: '/industries', text: 'View All Businesses' }"
        />
      </div>
      <div class="flex items-center justify-center">
        <CardsCalloutCard
          title="Region"
          text="See Assets"
          image="902b2028-8e01-475a-8655-b6acf3dd8a2f"
          :link="{ url: '/discover-southern-tier', text: 'View All Assets' }"
        />
      </div>
    </div>
    <div class="w-full flex items-center justify-center flex-col my-20 home__map">
      <BlocksPageHeadingOne title="Be in the Center of Growth" class="text-center w-full" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" />
        ACCESSIBLE - LOCATION IS EVERYTHING
      </h2>
      <IconsRegionalMap />
    </div>

    <div class="w-full flex items-center justify-center flex-col home__callout-two">
      <BlocksPageHeadingOne title="Discover New Places" class="w-full" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" />
        <strong>AUTHENTIC</strong>
        / REGIONAL ASSETS
      </h2>
      <div class="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="flex items-center justify-center">
          <CardsCalloutCard
            title="Nature"
            text="782+ Parks / Campgrounds /Trails"
            image="c2687378-a3d4-43aa-89a9-ae690d7d582a"
          />
        </div>
        <div class="flex items-center justify-center">
          <CardsCalloutCard title="Fun" text="8 HISTORIC CAROUSELS" image="9f85e15e-f667-4720-bedd-ea61e047a04e" />
        </div>
        <div class="flex items-center justify-center">
          <CardsCalloutCard title="Taste" text=" 55+ Craft Beverages" image="b6d225ea-251d-4b18-a529-098e687cb44b" />
        </div>
      </div>
    </div>
    <div class="w-full flex items-center justify-center flex-col">
      <BlocksPageHeadingOne title="Grow Here" class="w-full" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" />
        <strong>RESOURCEFUL</strong>
        / BUSINESS TOOLS &amp; PARTNERS
      </h2>
      <div
        class="w-full bg-cover bg-center bg-no-repeat bg-blend-darken home__callout-four"
        :style="{ '--home-grow-image': growImage }"
      >
        <div class="text-white font-bold">
          <h3>
            GROW
            <span class="cyan-txt">YOUR BUSINESS</span>
          </h3>
          <h3 class="uppercase">
            INVEST
            <span class="cyan-txt">IN THE AREA</span>
          </h3>
          <h3 class="uppercase">
            START
            <span class="cyan-txt">YOUR CAREER</span>
          </h3>
          <h3 class="uppercase">
            RELOCATE
            <span class="cyan-txt">YOUR BUSINESS</span>
          </h3>
          <h3 class="uppercase">
            ENJOY
            <span class="cyan-txt">THE AREA</span>
          </h3>
        </div>
      </div>
    </div>
    <div class="w-full flex items-center justify-center flex-col home__callout-three">
      <div class="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="flex items-center justify-center">
          <CardsCalloutCard
            title="Begin"
            text="6 START UP AGENCIES/HUBS"
            image="6f40eee5-d591-4b0f-bb98-4875a6063606"
          />
        </div>
        <div class="flex items-center justify-center">
          <CardsCalloutCard
            title="Invest"
            text="12 PLANNING ORGANIZATIONS"
            image="bb182323-6241-4340-bbd6-cccb8442f0bd"
          />
        </div>
        <div class="flex items-center justify-center">
          <CardsCalloutCard title="Grow" text="8 CHAMBERs OF COMMERCE" image="c05d245e-318b-4c7b-a206-aeebd453a6d4" />
        </div>
      </div>
      <nuxt-link to="/partners" class="uppercase text-xs tracking-wide font-bold">
        View All Partners
        <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
      </nuxt-link>
    </div>
    <!-- <div class="w-full flex items-center justify-center flex-col">
      <BlocksPageHeadingOne
        title="Network &amp; Have Fun"
        class="w-full mb-6"
      />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" /> <strong> HAPPENING</strong> / BUSINESS AND
        LEISURE EVENTS
      </h2>
    </div> -->
    <div class="w-full flex items-center justify-center flex-col">
      <BlocksPageHeadingOne title="See Growth" class="w-full" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" />
        <strong>IMPACTFUL</strong>
        / COMPLETED PROJECTS
      </h2>
      <div class="w-full px-6 flex items-center justify-center flex-col my-6">
        <ProjectsProjectCard v-for="project in projects" :key="project.id" :project="project" />
      </div>
      <nuxt-link to="/public-investments" class="uppercase text-xs tracking-wide font-bold">
        View Public Investments
        <Icon name="lucide:arrow-right" class="-mb-0.5 ml-1" />
      </nuxt-link>
    </div>
    <!-- <div class="w-full flex items-center justify-center flex-col">
      <BlocksPageHeadingOne title="Be Inspired" class="w-full mb-6" />
      <h2 class="page__heading-two my-6">
        <BlocksSo height="2px" /> <strong>Exciting</strong> / Completed Projects
      </h2>
    </div> -->
  </div>
</template>
<style>
@reference "~/assets/css/main.css";

.home {
  &__intro {
    background-color: rgba(0, 0, 0, 0.65);
    background-blend-mode: darken;
    /* 387825b1-f1d4-41d9-aca5-66eff7a8da61 */
    /* 47b6f3dc-c307-4d60-be2b-63a2bbb89d78 */
    background-image: var(--home-intro-image);
    box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.85);
    @apply lg:bg-fixed bg-center bg-cover bg-no-repeat flex flex-col items-center justify-center relative w-full px-6 py-20 mb-20;

    &-welcome {
      @apply uppercase text-white;

      h1 {
        font-size: 20px;

        @media (min-width: 48rem) {
          font-size: 10vw;
        }

        @media (min-width: 80rem) {
          font-size: 120px;
        }

        @apply mb-6 md:mb-0 md:mr-10 tracking-wider md:tracking-wide;
      }

      #portal-logo {
        width: auto;
        height: 150px;

        @media (min-width: 48rem) {
          height: 90px;
        }

        .cls-2 {
          fill: var(--cyan2);
        }

        .cls-3 {
          fill: var(--white);
        }
      }
    }

    &-caption {
      width: 90%;

      @media (min-width: 64rem) {
        width: 700px;
      }

      @media (min-width: 80rem) {
        width: 820px;
      }
    }

    .new-york-state {
      .cls-2 {
        opacity: 0.4;
      }

      .cls-1 {
        stroke: var(--navy);
        fill: var(--cyan2);
        transition: all 0.3s var(--curve);
        transform-origin: center;
        z-index: 1;
        animation: backgroundFade 7s infinite;

        &:hover {
          fill: var(--red);
          transform: scale(1.03);

          box-shadow: 0px 2px 10px rgba(0, 0, 0, 1);
          z-index: 10;
        }
      }

      #tompkins {
        animation-delay: 0s;
      }

      #tioga {
        animation-delay: 0.5s;
      }

      #cortland {
        animation-delay: 1s;
      }

      #broome {
        animation-delay: 1.5s;
      }

      #chenango {
        animation-delay: 2s;
      }

      #delaware {
        animation-delay: 2.5s;
      }

      #otsego {
        animation-delay: 3s;
      }

      #schoharie {
        animation-delay: 3.5s;
      }
    }
  }

  &__directory {
    @apply my-8 lg:my-20;

    h2 {
      width: 100%;
      font-size: 54px;
      @apply mb-8 leading-3;

      @media (min-width: 48rem) {
        width: 900px;
      }

      @media (min-width: 80rem) {
        width: 1020px;
      }
    }

    &-item {
      width: 100%;
      @apply flex flex-col md:flex-row items-center justify-center text-left mb-4;

      @media (min-width: 48rem) {
        width: 900px;
      }

      @media (min-width: 80rem) {
        width: 1020px;
      }

      h5 {
        @apply uppercase tracking-wide relative;

        @media (min-width: 48rem) {
          width: 350px;
        }
      }

      h5::after {
        @media (min-width: 48rem) {
          content: '';
          position: absolute;
          right: 10px;
          top: calc(50% - 1px);
          width: 50px;
          height: 2px;
          background: var(--cyan2);
        }
      }

      p {
        font-size: 12px;
        @apply mt-2 md:mt-0 md:ml-6;

        @media (min-width: 48rem) {
          width: 550px;
        }

        @media (min-width: 80rem) {
          width: 670px;
        }
      }
    }
  }

  &__callout-one,
  &__callout-two,
  &__callout-three {
    @apply my-8 lg:my-20;

    @media (min-width: 48rem) {
      width: 900px;
    }

    @media (min-width: 64rem) {
      width: 1024px;
    }

    @media (min-width: 80rem) {
      width: 1250px;
    }
  }

  &__map {
    @apply my-20 px-12;

    @media (min-width: 48rem) {
      width: 900px;
    }

    @media (min-width: 64rem) {
      width: 1024px;
    }

    @media (min-width: 80rem) {
      width: 1250px;
    }

    svg {
      width: 100%;
      height: auto;
      max-width: 1000px;
      filter: drop-shadow(4px 4px 5px rgba(0, 0, 0, 0.05));
    }
  }

  &__callout-four {
    background-color: rgba(0, 0, 0, 0.65);
    background-image: var(--home-grow-image);
    backdrop-filter: blur(15px);
    @apply flex items-center justify-center py-32 my-6 bg-top bg-cover bg-no-repeat bg-blend-darken relative;

    div {
      @apply w-full px-6;
      max-width: 1020px;
      font-size: 22px;

      @media (min-width: 64rem) {
        font-size: 32px;
      }
    }
  }
}

@keyframes backgroundFade {
  0% {
    opacity: 0.75;
    transform: scale(1);
    fill: var(--cyan2);
  }

  50% {
    opacity: 1;
    transform: scale(1.02);
    fill: var(--navy);
  }

  100% {
    opacity: 0.75;
    transform: scale(1);
    fill: var(--cyan2);
  }
}
</style>
