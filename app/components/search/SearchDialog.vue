<script setup lang="ts">
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '~/components/ui/dialog'

// The site search dialog. Mount it once in the layout; it opens from useSearchOpen (the header button toggles that)
// and from Cmd/Ctrl+K and `/` anywhere that is not a text field. Closes on choosing a result and on route change.
const { isOpen: open } = useSearchOpen()
const query = ref('')
const route = useRoute()

function typingInField(event: KeyboardEvent) {
  const el = event.target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

useEventListener('keydown', (event: KeyboardEvent) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
  } else if (
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !typingInField(event) &&
    !open.value
  ) {
    event.preventDefault()
    open.value = true
  }
})

watch(
  () => route.fullPath,
  () => (open.value = false),
)
watch(open, (isOpen) => {
  if (!isOpen) query.value = ''
})

function viewAll() {
  open.value = false
  navigateTo({ path: '/search', query: query.value.trim() ? { q: query.value.trim() } : {} })
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="top-[8vh] flex max-h-[84vh] translate-y-0 flex-col gap-3 overflow-hidden rounded-2xl p-4 sm:max-w-2xl"
      :show-close-button="true"
      @open-auto-focus.prevent="
        ($event.currentTarget as HTMLElement | null)?.querySelector<HTMLInputElement>('input')?.focus()
      "
    >
      <DialogTitle class="sr-only">Search</DialogTitle>
      <DialogDescription class="sr-only">
        Search services, partners, investments, opportunities, events and news, or ask a question.
      </DialogDescription>
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-6 pb-1">
        <SearchPanel v-model="query" @choose="open = false" />
      </div>
      <div v-if="query.trim().length >= 2" class="border-t border-brand-grey-light pt-3 text-right">
        <button
          type="button"
          class="text-sm font-bold text-brand-navy underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          @click="viewAll"
        >
          Open on the search page
        </button>
      </div>
    </DialogContent>
  </Dialog>
</template>
