<script setup lang="ts">
/**
 * AppDialog: a centered modal on the shadcn Dialog. Solid surface (it holds content), dimmed backdrop.
 *
 *   <AppDialog v-model:open="open" title="Remove partner" description="This can't be undone.">
 *     …body…
 *     <template #footer><AppButton variant="default" @click="open = false">Done</AppButton></template>
 *   </AppDialog>
 *
 * Slots: trigger (renders the opener), default, footer. For a phone-first panel use AppSheet, which becomes this
 * dialog on desktop.
 */
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog'

defineProps<{ title: string; description?: string; showClose?: boolean }>()
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger v-if="$slots.trigger" as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogContent
      :show-close-button="showClose !== false"
      class="card-surface border-0 bg-surface-raised text-foreground sm:rounded-[var(--radius-panel)]"
    >
      <DialogHeader>
        <DialogTitle class="font-regular text-lg">{{ title }}</DialogTitle>
        <DialogDescription v-if="description">{{ description }}</DialogDescription>
      </DialogHeader>
      <slot />
      <DialogFooter v-if="$slots.footer">
        <slot name="footer" />
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
