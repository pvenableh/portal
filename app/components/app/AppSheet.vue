<script setup lang="ts">
/**
 * AppSheet: a bottom sheet on phones (< 768px) with detents and drag-to-dismiss, an AppDialog on larger screens.
 *
 *   <AppSheet v-model:open="open" title="More" :detents="[0.5, 0.92]">…</AppSheet>
 *
 * - `detents`: visible heights as fractions of the screen, lowest first. The sheet opens at `initialDetent`.
 * - Drag the grabber or the title down to the next detent, or past the lowest one to close. A quick flick works too.
 * - `variant="glass"` for menus (chrome); the default is a solid surface because sheets usually hold content.
 * - Escape, a tap on the backdrop and the close button all close it. Reduced motion: no spring, a short fade.
 */
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    detents?: number[]
    initialDetent?: number
    variant?: 'solid' | 'glass'
  }>(),
  { description: undefined, detents: () => [0.55, 0.92], initialDetent: 0, variant: 'solid' },
)
const open = defineModel<boolean>('open', { default: false })

const mounted = useMounted()
const query = useMediaQuery('(max-width: 767px)')
// Server and first client render agree (dialog); the phone sheet takes over after mount.
const isPhone = computed(() => mounted.value && query.value)
const haptic = useHaptic()

const CLOSE_MS = 280
const detentPx = ref<number[]>([])
const index = ref(props.initialDetent)
const dragY = ref(0)
const dragging = ref(false)
const entered = ref(false)
const closing = ref(false)
let startY = 0
let lastY = 0
let lastT = 0
let velocity = 0

const sheetHeight = computed(() => Math.max(...detentPx.value, 0))
const visible = computed(() => (closing.value || !entered.value ? 0 : (detentPx.value[index.value] ?? 0)))
const hidden = computed(() => sheetHeight.value - visible.value)
const style = computed(() => ({
  height: `${sheetHeight.value}px`,
  transform: `translate3d(0, ${Math.max(0, hidden.value + dragY.value)}px, 0)`,
}))

function measure() {
  const vh = window.innerHeight
  detentPx.value = [...props.detents].sort((a, b) => a - b).map((f) => Math.round(vh * f))
}

watch(open, (value) => {
  if (!value || !isPhone.value) return
  measure()
  index.value = Math.min(props.initialDetent, detentPx.value.length - 1)
  closing.value = false
  dragY.value = 0
  entered.value = false
  requestAnimationFrame(() => requestAnimationFrame(() => (entered.value = true)))
})

function requestClose() {
  if (closing.value) return
  closing.value = true
  dragY.value = 0
  setTimeout(() => {
    open.value = false
    closing.value = false
  }, CLOSE_MS)
}

function onDown(e: PointerEvent) {
  dragging.value = true
  startY = lastY = e.clientY
  lastT = e.timeStamp
  velocity = 0
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!dragging.value) return
  const dy = e.clientY - startY
  // Dragging up past the tallest detent resists.
  dragY.value = dy < 0 && index.value === detentPx.value.length - 1 ? dy / 6 : dy
  velocity = (e.clientY - lastY) / Math.max(1, e.timeStamp - lastT)
  lastY = e.clientY
  lastT = e.timeStamp
}
function onUp() {
  if (!dragging.value) return
  dragging.value = false
  const current = visible.value - dragY.value // where the top edge would sit, as a visible height
  dragY.value = 0
  const targets = [0, ...detentPx.value]
  let next = targets.reduce((best, t) => (Math.abs(t - current) < Math.abs(best - current) ? t : best), targets[0]!)
  if (Math.abs(velocity) > 0.5) {
    const sorted = [...targets].sort((a, b) => a - b)
    const at = sorted.indexOf(visible.value)
    next = velocity > 0 ? (sorted[Math.max(0, at - 1)] ?? 0) : (sorted[Math.min(sorted.length - 1, at + 1)] ?? 0)
  }
  if (next === 0) return requestClose()
  const target = detentPx.value.indexOf(next)
  if (target !== index.value) haptic.detentSnap()
  index.value = target
}
</script>

<template>
  <AppDialog
    v-if="!isPhone"
    v-model:open="open"
    :title="title"
    :description="description"
  >
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </AppDialog>

  <DialogRoot v-else :open="open" @update:open="(v) => (v ? (open = true) : requestClose())">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-50 bg-brand-navy/40 transition-opacity duration-[280ms] ease-[var(--ease-ios)]"
        :class="entered && !closing ? 'opacity-100' : 'opacity-0'"
        @click="requestClose"
      />
      <DialogContent
        class="fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-[28px] text-foreground outline-none"
        :class="[
          variant === 'glass' ? 'glass' : 'bg-surface-raised shadow-[0_-8px_40px_-12px_rgb(1_21_41/0.35)]',
          dragging ? '' : 'transition-transform duration-[380ms] ease-[var(--ease-ios)] motion-reduce:duration-150',
        ]"
        :style="style"
        @escape-key-down.prevent="requestClose"
        @interact-outside.prevent
      >
        <div
          class="shrink-0 cursor-grab touch-none px-5 pt-2 pb-2 select-none active:cursor-grabbing"
          @pointerdown="onDown"
          @pointermove="onMove"
          @pointerup="onUp"
          @pointercancel="onUp"
        >
          <div class="mx-auto mb-2 h-1.5 w-10 rounded-full bg-foreground/20" aria-hidden="true" />
          <div class="flex items-center justify-between">
            <DialogTitle class="font-regular text-lg">{{ title }}</DialogTitle>
            <button
              type="button"
              class="ios-press -mr-2 grid size-9 place-items-center rounded-full text-muted-foreground"
              aria-label="Close"
              @pointerdown.stop
              @click="requestClose"
            >
              <Icon name="lucide:x" class="size-5" />
            </button>
          </div>
          <DialogDescription v-if="description" class="text-sm text-muted-foreground">
            {{ description }}
          </DialogDescription>
        </div>
        <div
          class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"
          :style="{ paddingBottom: `calc(${hidden}px + var(--safe-bottom) + 1rem)` }"
        >
          <slot />
          <div v-if="$slots.footer" class="mt-4"><slot name="footer" /></div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
