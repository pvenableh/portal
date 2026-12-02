import { setupCalendar, Calendar } from 'v-calendar'
import 'v-calendar/style.css'

// The events page calendar. Client only: v-calendar reads the window.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(setupCalendar, {})
  nuxtApp.vueApp.component('VCalendar', Calendar)
})
