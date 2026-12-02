<script setup lang="ts">
import { Input } from '~/components/ui/input'
import { SEARCH_MAX_LENGTH } from '#shared/search'

// The search box: a labelled text field in a search landmark, with a clear button. Enter submits (the parent decides
// what that means); ArrowDown asks the parent to move into the results.
const model = defineModel<string>({ required: true })
defineProps<{ placeholder?: string; autofocus?: boolean }>()
const emit = defineEmits<{ submit: []; down: [] }>()

const input = ref<InstanceType<typeof Input> | null>(null)
defineExpose({ focus: () => (input.value?.$el as HTMLInputElement | undefined)?.focus() })

function clear() {
  model.value = ''
  ;(input.value?.$el as HTMLInputElement | undefined)?.focus()
}
</script>

<template>
  <form role="search" class="relative" @submit.prevent="emit('submit')">
    <label for="portal-search-input" class="sr-only">Search so-tier.com</label>
    <Icon
      name="lucide:search"
      class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-brand-grey"
      aria-hidden="true"
    />
    <Input
      id="portal-search-input"
      ref="input"
      v-model="model"
      type="search"
      inputmode="search"
      enterkeyhint="search"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      :maxlength="SEARCH_MAX_LENGTH"
      :placeholder="placeholder ?? 'Ask a question or search'"
      :autofocus="autofocus"
      class="h-12 rounded-full border-brand-grey-light bg-white pr-12 pl-12 text-base [&::-webkit-search-cancel-button]:appearance-none"
      @keydown.down.prevent="emit('down')"
    />
    <button
      v-if="model"
      type="button"
      class="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-brand-grey hover:bg-brand-grey-light/40 hover:text-brand-navy focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      aria-label="Clear search"
      @click="clear"
    >
      <Icon name="lucide:x" class="size-5" aria-hidden="true" />
    </button>
  </form>
</template>
