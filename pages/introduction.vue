<script setup></script>

<template>
  <div class="home relative mb-24 flex flex-col items-center justify-center">
    <div
      id="introduction-one"
      class="uk-width-1-1 uk-position-relative uk-flex uk-flex-column uk-flex-center uk-flex-middle"
    >
      <h1 class="uk-text-uppercase uk-text-center green bold">
        You Are <span class="white">The Southern Tier.</span>
      </h1>

      <h3 class="uk-text-uppercase green bold uk-margin-remove">
        Eight Counties. One Region.
      </h3>
      <h5 class="uk-text-uppercase white bold uk-margin-remove">
        Introducing the Southern Tier Web Portal
      </h5>
      <a
        href="#introduction-two"
        class="uk-icon-button uk-margin-top"
        uk-icon="arrow-down"
        uk-scroll="duration:300"
      ></a>
    </div>
    <div
      id="introduction-two"
      class="uk-width-1-1 uk-position-relative uk-flex uk-flex-middle uk-flex-center uk-margin-remove-top"
    >
      <div id="introduction-two-text" class="uk-width-1-2@s uk-padding-large">
        <h2 class="uk-text-uppercase bold dark-green section-title">
          What is it?
        </h2>
        <p class="white">
          The Southern Tier region’s <span class="bold">web portal</span> will
          showcase everything we have to offer. Designed to promote our economy,
          create new connections, and develop new opportunities.
        </p>
        <h5 class="white">
          That is why we want <span class="bold">you</span>!
        </h5>
      </div>
      <div
        id="introduction-two-graphics"
        class="uk-width-1-2@s uk-position-relative"
        uk-parallax="scale:0.75,1;"
      >
        <div id="ny-state"></div>
        <div id="southern-tier"></div>
        <div id="imac">
          <svg
            id="Layer_1"
            data-name="Layer 1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 469.33"
          >
            <title>imac</title>
            <path
              d="M469.33,21.33H42.67A42.72,42.72,0,0,0,0,64V362.67a42.71,42.71,0,0,0,42.67,42.66H192c-.46,17.06-3.73,44.31-15.89,57.11A20.93,20.93,0,0,1,160,469.33a10.67,10.67,0,1,0,0,21.34H352a10.67,10.67,0,0,0,0-21.34,20.9,20.9,0,0,1-16.13-6.89c-12.17-12.8-15.44-40.05-15.9-57.11H469.33A42.7,42.7,0,0,0,512,362.67V64A42.72,42.72,0,0,0,469.33,21.33Zm-271.6,448c12.88-19.75,15.37-48.18,15.69-64h85.16c.32,15.82,2.81,44.25,15.69,64ZM490.67,362.67A21.36,21.36,0,0,1,469.33,384H42.67a21.36,21.36,0,0,1-21.34-21.33V320H490.67Zm0-64H21.33V64A21.36,21.36,0,0,1,42.67,42.67H469.33A21.36,21.36,0,0,1,490.67,64V298.67Z"
              transform="translate(0 -21.33)"
            />
            <circle cx="256" cy="330.67" r="21.33" />
          </svg>
        </div>
      </div>
      <div id="lines">
        <svg
          id="line-1"
          data-name="Layer 1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1239.4 287.11"
        >
          <path
            class="cls-1"
            d="M-33,267.61l283,19,248-126,238,44,260-52,210-152"
            transform="translate(33.04 -0.12)"
          />
        </svg>
        <svg
          id="line-2"
          data-name="Layer 1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1266.15 195.23"
        >
          <path
            class="cls-1"
            d="M-36,194.61l282-36,246,1,252-74,248-85,238,30"
            transform="translate(36.08 0.01)"
          />
        </svg>
        <svg
          id="line-3"
          data-name="Layer 1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1268.36 210.19"
        >
          <path
            class="cls-1"
            d="M-33,209.61l276-101,253,39,242-114,259-33,238,59"
            transform="translate(33.21 0.01)"
          />
        </svg>
      </div>

      <div></div>
    </div>
    <div
      id="introduction-three"
      class="uk-width-1-1 uk-position-relative uk-margin-remove-top uk-flex uk-flex-center uk-flex-middle uk-flex-column"
    >
      <h2 class="uk-text-uppercase bold grey section-title">
        Featuring<br />Regional<br />Statistics
      </h2>
      <ul class="bold">
        <li uk-scrollspy="cls: uk-animation-slide-left-small;repeat: true">
          SO AUTHENTIC > REGIONAL ASSETS
        </li>
        <li
          uk-scrollspy="cls: uk-animation-slide-left-small;delay: 200;repeat: true"
        >
          SO PROMISING > INDUSTRY / BUSINESS DATA
        </li>
        <li
          uk-scrollspy="cls: uk-animation-slide-left-small;delay: 400;repeat: true"
        >
          SO RESOURCEFUL > SHOWCASING ORGANIZATIONS
        </li>
        <li
          uk-scrollspy="cls: uk-animation-slide-left-small; delay: 600; repeat: true"
        >
          SO THRIVING > FEATURING PROJECTS
        </li>
        <li
          uk-scrollspy="cls: uk-animation-slide-left-small; delay: 800;repeat: true"
        >
          SO EXCITING > EVENTS
        </li>
        <li
          uk-scrollspy="cls: uk-animation-slide-left-small; delay: 1000;repeat: true"
        >
          SO HAPPENING > NEWS, STORIES, ANNOUNCEMENTS
        </li>
      </ul>
      <svg
        id="graph"
        data-name="Layer 1"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 461 521"
      >
        <title>Graph</title>
        <g id="Group_4179" data-name="Group 4179">
          <rect
            id="rectangle-1"
            data-name="Rectangle 642"
            class="cls-1"
            y="168"
            width="68"
            height="353"
          />
          <rect
            id="rectangle-2"
            data-name="Rectangle 643"
            class="cls-1"
            x="131"
            width="68"
            height="521"
          />
          <rect
            id="rectangle-3"
            data-name="Rectangle 644"
            class="cls-1"
            x="262"
            y="286"
            width="68"
            height="235"
          />
          <rect
            id="rectangle-4"
            data-name="Rectangle 645"
            class="cls-1"
            x="393"
            y="456"
            width="68"
            height="65"
          />
        </g>
      </svg>
    </div>
    <div id="introduction-four" class="uk-width-1-1 uk-margin-remove-top">
      <h2 class="uk-text-uppercase bold blue section-title">
        Designed For You
      </h2>
      <p class="white">
        This platform, created to feature all things Southern Tier, is designed
        for you to showcase your:
      </p>
      <ul class="white bold">
        <li>- BUSINESS / ORGANIZATION</li>
        <li>- EVENTS</li>
        <li>- WORK / PROJECTS / INVESTMENTS</li>
        <li>- NEWS</li>
        <li>- STORIES</li>
      </ul>
    </div>
    <div
      id="introduction-five"
      class="uk-width-1-1 uk-margin-remove-top uk-flex uk-flex-center uk-flex-middle"
    >
      <div class="uk-padding-large">
        <h2 class="uk-text-uppercase bold uk-margin-large-top section-title">
          Purpose
        </h2>
        <p class="uk-margin-large-bottom">
          The Southern Tier portal will bring
          <strong>all of the region’s data</strong>, initiatives, news,
          projects, stories, events into one place to
          <strong>inform, excite</strong>, and show why our region is the right
          decision for anyone looking to <strong>invest</strong> in,
          <strong>hire</strong> from, <strong>relocate</strong> to,
          <strong>start</strong> a business, and <strong>experience</strong> a
          new adventure.
        </p>
      </div>
    </div>
    <div id="introduction-six" class="uk-width-1-1 uk-margin-remove-top">
      <div class="uk-text-center">
        <h4 class="white bold" uk-scrollspy="cls: uk-animation-slide-top-small">
          8 Counties = 1 Region
        </h4>
        <h4
          class="white bold"
          uk-scrollspy="cls: uk-animation-slide-bottom-small;delay: 200"
        >
          Together we are stronger.
        </h4>
      </div>
    </div>
    <div
      id="introduction-seven"
      class="uk-width-1-1 uk-margin-remove-top uk-flex uk-flex-center uk-flex-middle uk-flex-column"
    >
      <h2
        class="uk-text-uppercase uk-text-center bold red uk-margin-remove-bottom section-title"
      >
        What's more exciting?
      </h2>
      <div class="uk-card uk-card-default uk-card-body uk-margin-large-top">
        <h3 class="uk-card-title">30 Projects or <strong>300</strong>?</h3>
        <p class="bold">Let's get to work...together!</p>
      </div>
      <div
        class="uk-card uk-card-default uk-card-body uk-margin-large-top uk-margin-large-bottom"
      >
        <h3 class="uk-card-title">22 Events or <strong>124</strong>?</h3>
        <p class="bold">Now there is a lot to do!</p>
      </div>
      <div class="uk-card uk-card-default uk-card-body uk-margin-large-bottom">
        <h3 class="uk-card-title">5 Parks or <strong>46</strong>?</h3>
        <p class="bold">Time to get outside and move!</p>
      </div>
      <h5 class="bold uk-text-uppercase uk-margin-remove-top">
        Imagine how strong we could be together...
      </h5>
    </div>
    <div id="introduction-eight" class="uk-width-1-1 uk-margin-remove-top">
      <h2 class="uk-text-uppercase bold dark-blue section-title">
        Why should <br />you participate?
      </h2>

      <ul class="white bold">
        <li>
          - GET NOTICED AND BE ACCESSIBLE TO A WIDER AUDIENCE AND OUTSIDE
          MARKETS
        </li>
        <li>- FORM NEW PARTNERSHIPS</li>
        <li>- LEARN AND CONNECT TO WHAT’S HAPPENING THROUGHOUT THE REGION</li>
        <li>- HELP PROMOTE OUR REGION AS A WHOLE</li>
      </ul>
    </div>
    <div
      id="introduction-nine"
      class="uk-width-1-1 uk-flex uk-flex-center uk-flex-middle uk-flex-column uk-margin-remove-top"
    >
      <div class="uk-padding-large uk-padding-small-bottom">
        <h2
          class="uk-text-uppercase bold red uk-text-center section-title"
          uk-scrollspy="cls: uk-animation-shake;"
        >
          Get Involved
        </h2>
        <p>
          It’s easy. <strong>Submit your information</strong> below and our team
          will contact you to create your account for you to manage your data.
        </p>

        <p>
          But, <strong>hurry</strong>, we are launching in
          <strong>Fall 2022</strong>. Submit your info before
          <strong><span class="green-bg">September 15th, 2022</span></strong> to
          be included when we launch!
        </p>
      </div>
      <!-- <user-signup></user-signup> -->
    </div>

    <div id="counties">
      <h2>BROOME</h2>
      <h2>CHENANGO</h2>
      <h2>CORTLAND</h2>
      <h2>DELAWARE</h2>
      <h2>OTSEGO</h2>
      <h2>SCHOHARIE</h2>
      <h2>TIOGA</h2>
      <h2>TOMPKINS</h2>
    </div>
  </div>
</template>
<style lang="postcss">
.home {
  h1 {
    @media (min-width: theme('screens.xl')) {
      font-size: 64px;
    }
  }
  #counties {
    position: fixed;
    z-index: 10;
    top: -1px;
    left: -1px;
    h2 {
      margin: 0px;
      font-family: var(--body-font-bold);
      line-height: 42px;
      color: rgba(var(--white), 0.1);
      font-size: 56px;
      @media (min-width: theme('screens.sm')) {
        line-height: 56px;
        color: rgba(var(--white), 0.1);
        font-size: 72px;
      }
      @media (min-width: theme('screens.md')) {
        line-height: 63px;
        color: rgba(var(--white), 0.15);
        font-size: 86px;
      }
    }
  }
  #introduction {
    color: var(--grey);
    .section-title {
      font-size: 32px;
      line-height: 28px;
      @media (min-width: theme('screens.sm')) {
      }
      @media (min-width: theme('screens.md')) {
        font-size: 64px;
        line-height: 46px;
      }
    }
    #introduction-one {
      height: 500px;
      background-image: url('/images/introduction/southern-tier-field.png');
      background-repeat: no-repeat;
      background-position: center;
      background-size: cover;
      background-color: rgba(var(--black), 0.5);
      background-blend-mode: darken;
    }
    /*   h1 {
        font-size: 64px;
        line-height: 46px;
        @media (min-width: theme('screens.sm')) {
          font-size: 88px;
          line-height: 56px;
        }
        @media (min-width: theme('screens.md')) {
          font-size: 142px;
          line-height: 88px;
        }
        span {
          display: block;
          font-size: 22px;
          @media (min-width: theme('screens.sm')) {
            font-size: 36px;
          }
          @media (min-width: theme('screens.md')) {
            font-size: 72px;
          }
        }
      }
      h3 {
        font-size: 18px;
        @media (min-width: theme('screens.sm')) {
          font-size: 24px;
        }
        @media (min-width: theme('screens.md')) {
        }
      }
      h5 {
        font-size: 14px;
        @media (min-width: theme('screens.sm')) {
          font-size: 16px;
        }
        @media (min-width: theme('screens.md')) {
        }
      }
      .uk-icon-button {
        background: none;
        border: var(--green;
        border: thin solid var(--green);
        z-index: 15;
        svg {
          fill: var(--green);
          line {
            stroke: var(--green) !important;
            width: 2px;
          }
        }
      } */
  }
  /* #introduction-two {
      background: var(--greenGradient);
      z-index: 15;
      overflow: hidden;
      flex-direction: column;
      padding-top: 30px;
      padding-bottom: 30px;
      @media (min-width: theme('screens.sm')) {
        flex-direction: row;
      }
      #introduction-two-text {
        z-index: 10;
        p {
          font-size: 22px;
        }
        h5 {
          font-size: 26px;
        }
      }
      #introduction-two-graphics {
        z-index: 5;
        height: 250px;
        #ny-state {
          z-index: 1;
          position: absolute;
          right: calc(50% - 150px);
          bottom: 0px;
          width: 300px;
          height: 250px;
          background-image: url('/images/introduction/new-york-state-no-shadow.svg');
          background-size: 300px auto;
          background-position: 60% center;
          // background-attachment: fixed;
          background-repeat: no-repeat;
          opacity: 1;
          @media (min-width: theme('screens.sm')) {
            bottom: -40px;
            width: 450px;
            height: 300px;
            background-size: 400px auto;
            right: calc(50% - 225px);
            // background-position: right center;
          }

          @media (min-width: theme('screens.md')) {
            width: 800px;
            height: 600px;
            background-size: 800px auto;
            bottom: -150px;
            right: -40px;
          }
        }
        #southern-tier {
          z-index: 10;
          opacity: 1;
          position: absolute;
          width: 100px;
          height: 70px;
          bottom: 72px;
          right: calc(50% - 60px);
          background-image: url('/images/introduction/southern-tier-no-shadow.svg');
          background-size: contain;
          background-position: center;
          background-repeat: no-repeat;
          animation: scaleUpDown 10s linear 0s infinite;
          @media (min-width: theme('screens.sm')) {
            width: 140px;
            height: 90px;
            right: calc(50% - 80px);
            bottom: 42px;
          }
          @media (min-width: theme('screens.md')) {
            width: 220px;
            height: 160px;
            bottom: 10px;
            right: 220px;
          }
        }
        @keyframes scaleUpDown {
          0% {
            transform: scale(1);
          }
          60% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
          }
        }
        #imac {
          z-index: 5;
          opacity: 1;
          position: absolute;
          right: calc(50% - 70px);
          bottom: 35px;
          animation: scaleDownUp 10s linear 0s infinite;
          @media (min-width: theme('screens.sm')) {
            right: calc(50% - 90px);
            bottom: -15px;
          }
          @media (min-width: theme('screens.md')) {
            bottom: -80px;
            right: 190px;
          }
          svg {
            width: 120px;
            height: auto;
            @media (min-width: theme('screens.sm')) {
              width: 165px;
            }
            @media (min-width: theme('screens.md')) {
              width: 280px;
            }
            path {
              fill: rgba(var(--white), 0.15);
            }
            circle {
              fill: rgba(var(--white), 0.15);
            }
          }
        }
        @keyframes scaleDownUp {
          0% {
            transform: scale(1);
          }
          60% {
            transform: scale(0.95);
          }
          100% {
            transform: scale(1);
          }
        }
      }
      #lines {
        width: 100%;
        height: auto;
        position: absolute;
        bottom: 150px;
        left: 0;
        z-index: 1;
        @media (min-width: theme('screens.sm')) {
        }
        @media (min-width: theme('screens.md')) {
          bottom: -10px;
        }
        svg {
          position: absolute;
          bottom: 30px;
          left: 0px;
          width: 100%;
          height: auto;
          opacity: 0.35;
          @media (min-width: theme('screens.md')) {
            opacity: 0.25;
          }
        }
        #line-1 {
          transform: scaleY(1.3);
          @media (min-width: theme('screens.md')) {
            transform: scaleY(1);
          }
          .cls-1 {
            stroke-dasharray: 1000;
            stroke-dashoffset: 2000;
            fill: none;
            stroke: var(--darkBlue);
            stroke-width: 2px;
            animation: draw-line 1s linear 0s infinite;
          }
        }
        #line-2 {
          transform: scaleY(0.8);
          @media (min-width: theme('screens.md')) {
            transform: scaleY(0.85);
          }
          .cls-1 {
            stroke-dasharray: 1000;
            stroke-dashoffset: 2000;
            fill: none;
            stroke: var(--darkBlue);
            stroke-width: 2px;
            animation: draw-line 1.5s linear 0.2s infinite;
          }
        }
        #line-3 {
          transform: scaleY(0.75);
          @media (min-width: theme('screens.md')) {
            transform: scaleY(0.85);
          }
          .cls-1 {
            stroke-dasharray: 1000;
            stroke-dashoffset: 2000;
            fill: none;
            stroke: var(--darkBlue);
            stroke-width: 2px;
            animation: draw-line 2s linear 0.5s infinite;
          }
        }
        @keyframes draw-line {
          from {
            stroke: var(--darkBlue);
            stroke-dashoffset: 2000;
          }
          to {
            stroke: var(--darkBlue);
            stroke-dashoffset: 0;
          }
        }
      }
    }
    #introduction-three {
      z-index: 15;
      position: relative;
      padding-top: 30px;
      padding-bottom: 30px;
      @media (min-width: theme('screens.md')) {
        padding-top: 60px;
        padding-bottom: 60px;
      }
      h2 {
        align-self: flex-start;
        margin-bottom: 0px;
        @media (min-width: theme('screens.md')) {
          margin-bottom: 30px;
        }
      }
      ul {
        padding-left: 0px;
        z-index: 5;
        list-style-type: none;
        font-size: 15px;
        @media (min-width: 450px) {
          font-size: 18px;
        }
        @media (min-width: theme('screens.sm')) {
          font-size: 22px;
        }
        @media (min-width: theme('screens.md')) {
          font-size: 32px;
          width: 750px;
        }
      } */
  /* #graph {
        position: absolute;
        bottom: 0px;
        right: 30px;
        width: 280px;
        height: auto;
        z-index: 1;
        @media (min-width: theme('screens.md')) {
          right: 30px;
          width: 500px;
        }
        .cls-1 {
          fill: #4d4d4d;
          opacity: 0.11;
          isolation: isolate;

          transform-origin: bottom;
        }
        #rectangle-1 {
          animation: growChart 12s linear 3s infinite;
          transform: scaleY(0.5);
        }
        #rectangle-2 {
          animation: growChart 15s linear 0s infinite;
          transform: scaleY(0.5);
        }
        #rectangle-3 {
          animation: growChart 20s linear 0.5s infinite;
          transform: scaleY(0.5);
        }
        #rectangle-4 {
          animation: growChart 10s linear 2s infinite;
          transform: scaleY(0.5);
        }
        @keyframes growChart {
          0% {
            transform: scaleY(0.5);
          }
          50% {
            transform: scaleY(1);
          }
          100% {
            transform: scaleY(0.5);
          }
        }
      }
    }
    #introduction-four {
      background-image: url('/images/introduction/owego.jpg');
      background-repeat: no-repeat;
      background-position: center;
      background-size: cover;
      background-color: rgba(var(--black), 0.5);
      background-blend-mode: darken;
      padding-top: 30px;
      padding-bottom: 30px;
      @media (min-width: theme('screens.sm')) {
        padding-top: 50px;
        padding-bottom: 50px;
      }
      @media (min-width: theme('screens.md')) {
        padding-top: 70px;
        padding-bottom: 70px;
        background-attachment: fixed;
      }
      h2 {
        z-index: 15;
        padding-left: 30px;
        @media (min-width: theme('screens.sm')) {
          padding-left: 50px;
        }
        @media (min-width: theme('screens.md')) {
          padding-left: 70px;
        }
      }
      p {
        z-index: 15;
        padding-left: 30px;
        padding-right: 30px;
        font-size: 16px;
        @media (min-width: theme('screens.sm')) {
          padding-left: 50px;
          padding-right: 50px;
          font-size: 18px;
        }
        @media (min-width: theme('screens.md')) {
          padding-left: 70px;
          padding-right: 70px;
        }
      }
      ul {
        z-index: 15;
        list-style-type: none;
        font-size: 15px;
        margin-left: 20px;
        @media (min-width: 450px) {
          font-size: 18px;
        }
        @media (min-width: theme('screens.sm')) {
          font-size: 22px;
          margin-left: 60px;
        }
        @media (min-width: theme('screens.md')) {
          font-size: 32px;
          margin-left: calc(50% - 265px);
          width: 530px;
        }
      }
    }
    #introduction-five {
      z-index: 15;
      div {
        max-width: 700px;
        p {
          font-size: 22px;
        }
      }
    }
    #introduction-six {
      background: var(--redBlueGradient);
      padding-top: 60px;
      padding-bottom: 60px;
      @media (min-width: theme('screens.sm')) {
        padding-top: 80px;
        padding-bottom: 80px;
      }
      @media (min-width: theme('screens.md')) {
        padding-top: 100px;
        padding-bottom: 100px;
      }
      h4 {
        font-size: 22px;
        @media (min-width: theme('screens.sm')) {
          font-size: 32px;
        }
        @media (min-width: theme('screens.md')) {
          font-size: 42px;
        }
      }
    }
    #introduction-seven {
      padding-top: 30px;
      padding-bottom: 30px;
      @media (min-width: theme('screens.sm')) {
        padding-top: 50px;
        padding-bottom: 50px;
      }
      @media (min-width: theme('screens.md')) {
        padding-top: 70px;
        padding-bottom: 70px;
      }

      .uk-card {
        z-index: 15;
        background: var(--green);
        color: var(--blue);
        border-radius: 3px;
        box-shadow: 0px 2px 15px rgba(var(--black), 0.2);
        text-transform: uppercase;
        width: 350px;
        @media (min-width: theme('screens.sm')) {
          width: 425px;
        }
        @media (min-width: theme('screens.md')) {
          width: 520px;
        }
        .uk-card-title {
          color: var(--blue);
          text-transform: uppercase;
          font-size: 28px;
          @media (min-width: theme('screens.sm')) {
          }
          @media (min-width: theme('screens.md')) {
            font-size: 46px;
          }
        }
        p {
        }
      }
      h5 {
        font-size: 16px;
        @media (min-width: theme('screens.sm')) {
          font-size: 22px;
        }
        @media (min-width: theme('screens.md')) {
          font-size: 42px;
        }
      }
    }
    #introduction-eight {
      z-index: 15;
      background: var(--greenGradient);
      position: relative;
      padding-top: 30px;
      padding-bottom: 30px;
      @media (min-width: theme('screens.md')) {
        padding-top: 60px;
        padding-bottom: 60px;
      }
      h2 {
        align-self: flex-start;
        margin-bottom: 0px;
        padding-left: 30px;
        @media (min-width: theme('screens.sm')) {
          padding-left: 50px;
        }
        @media (min-width: theme('screens.md')) {
          padding-left: 70px;
          margin-bottom: 30px;
        }
      }
      ul {
        padding-left: 0px;
        z-index: 5;
        list-style-type: none;
        font-size: 15px;
        margin-left: 20px;
        margin-right: 20px;
        line-height: 1em;
        @media (min-width: theme('screens.sm')) {
          font-size: 18px;
          margin-left: 60px;
          margin-right: 60px;
        }
        @media (min-width: theme('screens.md')) {
          font-size: 32px;
          width: 680px;
          margin-left: calc(50% - 340px);
        }
        li {
          margin-bottom: 10px;
          @media (min-width: theme('screens.md')) {
            margin-bottom: 20px;
          }
        }
      }
    }
    #introduction-nine {
      padding-top: 40px;
      padding-bottom: 40px;
      z-index: 15;
      @media (min-width: theme('screens.md')) {
        padding-top: 60px;
        padding-bottom: 60px;
      }
      div {
        max-width: 600px;
      }
    }

    #user-signup {
      height: 465px;
      #user-signup-form {
        h5 {
          span {
            display: block;
          }
        }
        form {
          box-shadow: 0px 2px 20px rgba(var(--black), 0.2);
          background: var(--white);
          padding: 30px 15px;
          border-radius: 3px;
          border: thin solid rgba(var(--grey), 0.2);
          width: 300px;
          @media (min-width: theme('screens.sm')) {
            padding: 30px;
            width: 450px;
          }
          @media (min-width: theme('screens.md')) {
          }
          .input-container {
            width: 100%;
            flex-direction: row;
          }
          .uk-form-label {
            text-transform: uppercase;
            padding-right: 10px;
            display: inline-block;
            width: 80px;
          }
          .uk-input,
          .uk-textarea,
          .uk-select {
            border: none;
            border-bottom: thin solid var(--black)!important;
            outline: none;
            width: 200px;
          }
          .error {
            position: absolute;
            left: 90px;
            bottom: -18px;
            font-size: 10px;
            line-height: 10px;
            text-transform: uppercase;
            color: var(--red;
            font-family: var(--body-font-bold;
            text-align: right;
            @media (min-width: theme('screens.sm'))) {
              left: 170px;
            }
            @media (min-width: theme('screens.md'))) {
            }
          }
          .uk-button {
            display: block;
            margin: 40px auto 0px;
            border: thin solid rgba(var(--grey), 0.1);
            background: var(--green);
            color: var(--red);
            border-radius: 2px;
            font-size: 18px;
            font-family: var(--body-font-bold);
          }
        }
      }
      #spinner-loader {
        position: absolute;
        top: 50%;
        left: 50%;
        margin-left: -10px;
        margin-top: -10px;
        width: 20px;
        height: 20px;
        font-size: 20px;
        z-index: 5;
        background-image: url('/images/loader.gif');
        background-position: center;
        background-size: 20px 20px;
        background-repeat: no-repeat;
      }
      #response-box {
        max-width: 300px;
      }
      .checkmark__circle {
        stroke-dasharray: 166;
        stroke-dashoffset: 166;
        stroke-width: 2;
        stroke-miterlimit: 10;
        stroke: var(--red);
        fill: none;
        animation: stroke 0.6s var(--curve) forwards;
      }

      .checkmark {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: inline-block;
        stroke-width: 2;
        stroke: var(--white);
        stroke-miterlimit: 10;
        animation: fill 0.4s ease-in-out 0.4s forwards,
          scale 0.3s ease-in-out 0.9s both;
      }

      .checkmark__check {
        transform-origin: 50% 50%;
        stroke-dasharray: 48;
        stroke-dashoffset: 48;
        animation: stroke 0.3s var(--curve) 0.8s forwards;
      }
      @keyframes stroke {
        100% {
          stroke-dashoffset: 0;
        }
      }
      @keyframes scale {
        0%,
        100% {
          transform: none;
        }

        50% {
          transform: scale3d(1.1, 1.1, 1);
        }
      }
      @keyframes fill {
        100% {
          box-shadow: inset 0 0 0 30px var(--red);
        }
      }
    }
  } */
}
</style>
