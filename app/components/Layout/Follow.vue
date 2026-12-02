<template>
  <div
    class="
      w-full
      flex
      items-center
      justify-center
      flex-row flex-wrap
      py-12
      follow-col
    "
  >
    <h5 class="w-full text-center mb-2">{{ title }}</h5>
    <a
      v-for="(link, index) in links"
      :href="link.link"
      rel="noreferrer"
      target="_blank"
      class="flex items-center justify-center social-link animatedSVG"
    >
      <IconsInstagram v-if="link.platform === 'instagram'" />
      <IconsFacebook v-if="link.platform === 'facebook'" />
      <IconsTwitter v-if="link.platform === 'twitter'" />
      <IconsPinterest v-if="link.platform === 'pinterest'" />
      <IconsLinkedin v-if="link.platform === 'linkedin'" />
    </a>
  </div>
</template>
<script setup>
const props = defineProps({
  title: {
    type: String,
    default: 'Follow us',
  },
  links: {
    type: Array,
    default: null,
  },
})

// const component = computed(() => {
//   return () => import(`~/components/Icons/${this.icon}`)
// })
function capitalizeFirstLetter(string) {
  return string[0].toUpperCase() + string.slice(1)
}
</script>
<style  scoped>
.follow-col {
  h5 {
    letter-spacing: 0.4em;
    font-size: 10px;
    @apply uppercase;
  }

  .animatedSVG {
    padding: 12px;
    transition: all 0.3s var(--bounce);
    @apply mx-2;

    svg {
      height: 20px;
      width: auto;
      transition: all 0.7s var(--bounce);
      path {
        animation: pinkFill 10s ease-in-out 0.1s infinite;
      }
    }
  }
  .animatedSVG:hover {
    transform: scale(1.15);
    svg {
      transform: scale(1.3);
    }
  }
  .animatedSVG:nth-of-type(2) {
    path {
      animation-delay: 1s;
    }
  }
  .animatedSVG:nth-of-type(3) {
    path {
      animation-delay: 2s;
    }
  }
  .animatedSVG:nth-of-type(4) {
    padding: 5px;

    svg {
      height: 20px;

      path {
        animation-delay: 3s;
      }
    }
  }
  .animatedSVG:nth-of-type(5) {
    path {
      animation-delay: 4s;
    }
  }
}
@keyframes pinkFill {
  0% {
    fill: var(--gray);
  }

  25% {
    /* fill: var(--pink); */
  }
  50% {
    fill: #ff005c;
  }
  75% {
    /* fill: var(--green); */
  }
  100% {
    fill: var(--gray);
  }
}
</style>