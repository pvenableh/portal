<script setup lang="ts">
/**
 * ManageOrgSwitcher: for people who act for more than one organization. A pill with the current logo and name, opening
 * a menu of their organizations with logo, name and role, the current one ticked. Choosing one remembers it
 * (useChosenOrg) and opens its page (its Integrations, when that is the current page). Sits at the top of ManageNav's rail, and in the organization page's title actions
 * below lg (where there is no rail).
 *   <ManageOrgSwitcher :current="profile.id" />
 *   <ManageOrgSwitcher :current="org.id" block />            full width (the rail)
 *   <ManageOrgSwitcher :current="1" :partners="mock" preview />  styleguide: mock data, choosing navigates nowhere
 * Renders nothing for someone with a single organization.
 */
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import type { ManagePartnerLink } from '#shared/types/manage'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  current: number | null
  partners?: ManagePartnerLink[]
  block?: boolean
  preview?: boolean
}>()
const me = useManageMe()
const route = useRoute()
const chosen = useChosenOrg()
const partners = computed(() => props.partners ?? me.value?.partners ?? [])
const currentOrg = computed(() => partners.value.find((p) => p.id === props.current) ?? null)

function choose(id: number) {
  if (id === props.current || props.preview) return
  chosen.value = id
  // On an organization's Integrations, stay on Integrations.
  navigateTo(`/manage/partner/${id}${route.path.endsWith('/integrations') ? '/integrations' : ''}`)
}
</script>

<template>
  <DropdownMenu v-if="partners.length > 1">
    <DropdownMenuTrigger as-child>
      <button
        v-haptic
        type="button"
        class="ios-press inline-flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-surface-raised pr-3.5 pl-1.5 text-left text-sm ring-1 ring-border transition-colors hover:bg-foreground/[0.04]"
        :class="block ? 'w-full' : 'max-w-full'"
        v-bind="$attrs"
        :aria-label="`Organization: ${currentOrg?.name ?? 'none'}. Switch organization`"
      >
        <ManageLogo :logo="currentOrg?.logo" size="sm" class="rounded-full" />
        <span class="min-w-0 flex-1 truncate">{{ currentOrg?.name ?? 'Switch organization' }}</span>
        <Icon name="lucide:chevrons-up-down" class="size-4 shrink-0 text-ink-muted" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent :align="block ? 'start' : 'end'" class="w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-1.5">
      <DropdownMenuLabel class="px-2.5 py-2 text-xs font-normal text-muted-foreground">
        Your organizations ({{ partners.length }})
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        v-for="p in partners"
        :key="p.id"
        class="gap-3 rounded-xl px-2.5 py-2"
        :aria-current="p.id === current ? 'page' : undefined"
        @select="choose(p.id)"
      >
        <ManageLogo :logo="p.logo" size="sm" />
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="truncate">{{ p.name }}</span>
          <span class="text-xs text-muted-foreground">{{ p.role === 'owner' ? 'Owner' : 'Editor' }}</span>
        </span>
        <Icon v-if="p.id === current" name="lucide:check" class="size-4 text-accent-ink" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
