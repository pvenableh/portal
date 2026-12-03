<script setup lang="ts">
/**
 * ManagePartnerStatus: an organization's status menu for portal admins (publish, unpublish to draft, archive). Renders
 * nothing for anyone else. Posts to /api/manage/partners/<id>/status, which uses the admin's own Directus account and
 * logs the change, so it shows in Activity.
 *   <ManagePartnerStatus :id="o.id" :name="o.name" :status="o.status" @changed="refresh()" />
 *   <ManagePartnerStatus ... on-dark />   (on a navy hero)
 */
import { toast } from 'vue-sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import type { PartnerStatus } from '#shared/utils/manage'

const props = defineProps<{ id: number; name: string; status: string | null; onDark?: boolean }>()
const emit = defineEmits<{ changed: [status: PartnerStatus] }>()

const { me } = await useManage()
const haptic = useHaptic()
const busy = ref(false)
const current = computed(() => (props.status ?? 'draft') as PartnerStatus)

const OPTIONS: { status: PartnerStatus; label: string; hint: string; icon: string }[] = [
  { status: 'published', label: 'Publish', hint: 'Listed on Partners and in search', icon: 'circle-check' },
  { status: 'draft', label: 'Unpublish', hint: 'Back to draft, hidden from the site', icon: 'eye-off' },
  { status: 'archived', label: 'Archive', hint: 'Hidden and set aside', icon: 'archive' },
]
const options = computed(() =>
  OPTIONS.filter((o) => o.status !== current.value).map((o) =>
    o.status === 'draft' && current.value === 'archived'
      ? { ...o, label: 'Move to draft', hint: 'Out of the archive, still hidden' }
      : o,
  ),
)

async function set(status: PartnerStatus) {
  if (status !== 'published' && current.value === 'published') {
    if (
      !window.confirm(
        `Take ${props.name} off the site? Its page and search listing disappear until it’s published again.`,
      )
    )
      return
  }
  busy.value = true
  try {
    await $fetch(`/api/manage/partners/${props.id}/status`, { method: 'POST', body: { status } })
    haptic.success()
    toast.success(
      status === 'published'
        ? `${props.name} is published.`
        : status === 'draft'
          ? `${props.name} is a draft.`
          : `${props.name} is archived.`,
    )
    emit('changed', status)
  } catch (err) {
    haptic.error()
    toast.error(manageError(err, 'That didn’t work. Please try again.').message)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <DropdownMenu v-if="me?.admin">
    <DropdownMenuTrigger as-child>
      <AppButton
        size="sm"
        :variant="onDark ? 'glass' : 'ghost'"
        :disabled="busy"
        :aria-label="`Change the status of ${name}`"
      >
        <Icon
          :name="busy ? 'lucide:loader-circle' : 'lucide:toggle-right'"
          :class="['size-4', busy && 'animate-spin']"
        />
        Status
      </AppButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-72 max-w-[calc(100vw-2rem)] rounded-2xl p-1.5">
      <DropdownMenuLabel class="flex items-center gap-2 px-2.5 py-2 text-xs font-normal text-muted-foreground">
        Now
        <ManageStatus :status="current" />
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        v-for="o in options"
        :key="o.status"
        class="gap-3 rounded-xl px-2.5 py-2"
        @select="set(o.status)"
      >
        <Icon :name="`lucide:${o.icon}`" class="size-4 text-ink-muted" />
        <span class="flex min-w-0 flex-col">
          <span>{{ o.label }}</span>
          <span class="text-xs text-muted-foreground">{{ o.hint }}</span>
        </span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
