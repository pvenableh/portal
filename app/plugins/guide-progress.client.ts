/**
 * The Getting started card's "opened once" rows (docs/manage-guides-plan.md §6): after each navigation inside /manage,
 * the page just opened is noted on this device for the signed-in person (an organization's page, its integrations,
 * the review queue, the review guide). Runs after the workspace middleware has loaded the person, so `me` is known.
 * Writes only `localStorage`; never throws.
 */
export default defineNuxtPlugin(() => {
  const me = useManageMe()
  useRouter().afterEach((to, _from, failure) => {
    if (failure || !to.path.startsWith('/manage')) return
    recordGuideVisit(me.value?.id, to.path)
  })
})
