<script setup lang="ts">
/**
 * AppNextStep: the call to action every page ends with ("what should I do now?"). Put it as the last block of the page.
 *
 *   <AppNextStep
 *     title="Ready to talk to someone?"
 *     description="Tell us what you're trying to do and we'll point you to the right partner."
 *     :actions="[{ label: 'Find a partner', to: '/partners' }, { label: 'Browse events', to: '/events', variant: 'outline' }]"
 *   />
 *
 * Or fill the `actions` slot with your own buttons. Later the home question flow can feed `actions` from Directus.
 */
export interface NextStepAction {
  label: string
  to: string
  external?: boolean
  variant?: 'brand' | 'outline' | 'ghost'
}

withDefaults(
  defineProps<{ title: string; description?: string; eyebrow?: string; actions?: NextStepAction[] }>(),
  { description: undefined, eyebrow: 'Next step', actions: () => [] },
)
</script>

<template>
  <section class="px-4 py-10 md:px-8 md:py-16">
    <div
      class="relative mx-auto flex max-w-4xl flex-col items-center gap-4 overflow-hidden rounded-[var(--radius-panel)] bg-brand-navy px-6 py-10 text-center text-white md:px-12 md:py-14"
    >
      <div
        class="pointer-events-none absolute inset-0 opacity-60"
        style="background: radial-gradient(60% 90% at 85% 0%, rgb(0 255 255 / 0.28), transparent 70%)"
        aria-hidden="true"
      />
      <p class="eyebrow relative text-brand-aqua">{{ eyebrow }}</p>
      <h2 class="relative font-regular text-2xl leading-tight md:text-4xl">{{ title }}</h2>
      <p v-if="description" class="relative max-w-xl text-white/80">{{ description }}</p>
      <div v-if="actions.length || $slots.actions" class="relative mt-2 flex flex-wrap items-center justify-center gap-3">
        <slot name="actions">
          <AppButton
            v-for="action in actions"
            :key="action.to"
            :to="action.to"
            :external="action.external"
            :variant="action.variant ?? 'brand'"
            size="lg"
            :class="action.variant === 'outline' || action.variant === 'ghost' ? 'border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white' : ''"
          >
            {{ action.label }}
          </AppButton>
        </slot>
      </div>
    </div>
  </section>
</template>
