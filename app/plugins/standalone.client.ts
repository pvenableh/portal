/** Sets html[data-standalone] when the site runs from a home-screen icon (also set before first paint, see nuxt.config). */
export default defineNuxtPlugin(() => {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  if (standalone) document.documentElement.dataset.standalone = ''
})
