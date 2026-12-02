/**
 * Whether the search dialog (components/search/SearchDialog.vue) is open. The header's search button toggles it; the
 * dialog itself also opens on Cmd/Ctrl+K and `/`. Same API as the ST8 website's composable.
 */
export function useSearchOpen() {
  const open = useState('portal-search-open', () => false)

  function toggle() {
    open.value = !open.value
  }

  return { open, toggle }
}
