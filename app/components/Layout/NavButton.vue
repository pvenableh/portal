<template>
  <div id="nav-btn" @click.prevent="sideMenuToggle()">
    <div id="nav-icon">
      <span></span>
      <span></span>
      <span></span>
    </div>
  </div>
</template>
<script setup lang="ts">
function sideMenuToggle() {
  // const element = document.getElementById('nav-btn')
  // element.classList.toggle('open')
  const navToggle = document.getElementById('nav-drawer-toggle') as HTMLInputElement | null
  if (navToggle) navToggle.checked = !navToggle.checked
  openScreen()
}
</script>
<style scoped>
#nav-btn {
  bottom: 0;
  right: 0;
  z-index: 90;
  display: block;
  position: fixed;
  background: none;
  width: 20%;
  text-align: center;
  cursor: pointer;
  transition: 0.25s var(--curve);

  @media (min-width: 64rem) {
    display: none;
  }

  #nav-icon {
    width: 45px;
    height: 30px;
    position: relative;
    margin: 8px auto 10px;
    transform: rotate(0deg);
    cursor: pointer;

    @media (min-width: 64rem) {
      margin: 16px auto;
      width: 50px;
    }

    span {
      display: block;
      position: absolute;
      height: 1px;
      width: 90%;
      background: var(--navy);
      border-radius: 1px;
      opacity: 1;
      left: 0;
      transform: rotate(0deg);
      transition: 0.25s var(--curve);

      @media (min-width: 40rem) {
        width: 100%;
      }
    }

    span:nth-child(1) {
      top: 11px;
      transform-origin: left center;

      @media (min-width: 64rem) {
        top: 9px;
      }
    }

    span:nth-child(2) {
      top: 14px;
      transform-origin: left center;
      display: none;
    }

    span:nth-child(3) {
      top: 20px;
      transform-origin: left center;

      @media (min-width: 64rem) {
        top: 22px;
      }
    }
  }
}

#nav-btn.open {
  bottom: calc(100% - 70px);

  @media (min-width: 64rem) {
  }

  #nav-icon {
    width: 55px;

    span {
      background: var(--black);
    }

    span:nth-child(1) {
      transform: rotate(45deg);
      top: 1px;
      left: 8px;
      width: 80%;

      @media (min-width: 64rem) {
        top: 0;
        width: 100%;
      }
    }

    span:nth-child(2) {
      width: 0;
      opacity: 0;
    }

    span:nth-child(3) {
      transform: rotate(-45deg);
      top: 32px;
      left: 8px;
      width: 80%;

      @media (min-width: 64rem) {
        top: 35px;
        width: 100%;
      }
    }
  }
}
</style>
