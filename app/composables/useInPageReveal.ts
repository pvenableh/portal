import type { InjectionKey } from 'vue'
import { revealInPage } from '~/utils/pageScroll'

/** Provided by ManagePage: brings the content a control has just changed back into view (utils/pageScroll.ts). */
export const IN_PAGE_REVEAL: InjectionKey<(control: HTMLElement) => void> = Symbol('in-page-reveal')

/**
 * For in-page tabs and filters (AppSegmented, FiltersChips, FiltersSelect): call the returned function with the control's
 * element when the person picks another option. Inside a /manage page (ManagePage) the window then comes back to the
 * start of the content that changed if it had scrolled past it (`revealInPage`), once the new content is rendered;
 * anywhere else it does nothing, so the public pages keep their scroll. Changes that arrive through the route (a link,
 * history) don't call it.
 *
 *   const reveal = useInPageReveal()
 *   function select(value: string) { model.value = value; reveal(root.value) }
 */
export function useInPageReveal() {
  const reveal = inject(IN_PAGE_REVEAL, null)
  return (control: HTMLElement | null | undefined) => {
    if (!reveal || !control || !import.meta.client) return
    nextTick(() => requestAnimationFrame(() => reveal(control)))
  }
}

/** ManagePage's side: provides the reveal for the controls inside `page`. */
export function provideInPageReveal(page: Ref<HTMLElement | null>) {
  provide(IN_PAGE_REVEAL, (control) => {
    if (page.value?.isConnected && control.isConnected) revealInPage(control, page.value)
  })
}
