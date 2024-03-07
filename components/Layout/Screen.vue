<template>
  <div id="screen" class="fixed h-screen w-full screen cursor-pointer"></div>
</template>
<script setup>
</script>
<style scoped>
.screen {
  background-color: rgba(48, 54, 64, 0.4);
  /* opacity: 0.999999; */
  /* transition: all 0.95s var(--curve); */
  top: 0px;
  left: 0px;
  backdrop-filter: blur(2px);
  z-index: 20;

  @supports (-webkit-backdrop-filter: none) or (backdrop-filter: none) {
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    background-color: rgba(255, 255, 255, 0.5);
  }
}

/* .screen.open {
  visibility: visible;
} */
</style>
