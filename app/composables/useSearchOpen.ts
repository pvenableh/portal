/**
 * Whether the site search is open. A stub: the search session builds the UI (components/search/) and reads/writes this
 * state; the header's search button and any "/" shortcut already call `open()`. Shared across the app via useState.
 */
export function useSearchOpen() {
  const isOpen = useState('search-open', () => false)
  return {
    isOpen,
    open: () => (isOpen.value = true),
    close: () => (isOpen.value = false),
    toggle: () => (isOpen.value = !isOpen.value),
  }
}
