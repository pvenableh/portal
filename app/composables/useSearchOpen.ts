/**
 * Whether the search dialog (components/search/SearchDialog.vue) is open. The header's search button calls `open()`;
 * the dialog also opens on Cmd/Ctrl+K and `/`. Shared across the app via useState.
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
