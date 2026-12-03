<script setup lang="ts">
/**
 * ManageOrgSwitcher: for people who act for more than one organization. A pill in the organization page's hero (the
 * current logo and "Switch"), opening a menu of their organizations with logo, name and role, the current one ticked.
 * Choosing one remembers it (useChosenOrg) and opens its page.
 *   <ManageOrgSwitcher :current="profile.id" />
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

const props = defineProps<{ current: number }>()
const { me, setOrg } = await useManage()
const partners = computed(() => me.value?.partners ?? [])
const currentOrg = computed(() => partners.value.find((p) => p.id === props.current) ?? null)

function choose(id: number) {
  if (id === props.current) return
  setOrg(id)
  navigateTo(`/manage/partner/${id}`)
}
</script>

<template>
  <DropdownMenu v-if="partners.length > 1">
    <DropdownMenuTrigger as-child>
      <button
        v-haptic
        type="button"
        class="ios-press inline-flex h-11 items-center gap-2.5 rounded-full bg-white/10 pr-4 pl-1.5 text-sm text-white ring-1 ring-white/15 transition-colors hover:bg-white/15"
      >
        <ManageLogo :logo="currentOrg?.logo" size="sm" class="rounded-full" />
        <span class="font-regular">Switch organization</span>
        <Icon name="lucide:chevrons-up-down" class="size-4 text-white/70" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-1.5">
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
        <Icon v-if="p.id === current" name="lucide:check" class="size-4 text-[var(--accent-ink)]" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
