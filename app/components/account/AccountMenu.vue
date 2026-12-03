<script setup lang="ts">
/**
 * AccountMenu: the header's account control. Signed out: a "Sign in" pill that comes back to this page. Signed in: the
 * avatar (or initials), opening a menu with the workspace and sign out. Shown only with features.accounts.
 *
 * Client-only on purpose: public pages may be cached for everyone, so they render signed out on the server (st8-auth's
 * cached-pages plugin) and pick the session up in the browser. A placeholder of the same size avoids a jump.
 *   <AccountMenu />                      header (compact)
 *   <AccountMenu placement="sidebar" />  a sidebar (name shown)
 */
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'

const props = withDefaults(defineProps<{ placement?: 'header' | 'sidebar' }>(), { placement: 'header' })

const features = useFeatures()
const route = useRoute()
const { loggedIn, user } = useUserSession()
const { logout } = useAuth()
const avatarUrl = useAvatarUrl()

const name = computed(
  () =>
    [user.value?.first_name, user.value?.last_name].filter(Boolean).join(' ') || user.value?.email || 'Your account',
)
const initials = computed(
  () =>
    [user.value?.first_name, user.value?.last_name]
      .filter(Boolean)
      .map((s) => s!.trim()[0]?.toUpperCase())
      .join('') || (user.value?.email?.[0] ?? '?').toUpperCase(),
)
// Back to this page after signing in (not from the home page or the auth pages themselves).
const signInHref = computed(() =>
  route.path === '/' || route.path.startsWith('/login') || route.path.startsWith('/auth')
    ? '/login'
    : `/login?redirect=${encodeURIComponent(route.fullPath)}`,
)
const inWorkspace = computed(() => isWorkspacePath(route.path))
const signingOut = ref(false)

async function signOut() {
  signingOut.value = true
  try {
    await logout()
    clearNuxtState('manage-me')
    if (route.path.startsWith('/manage')) await navigateTo('/')
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <ClientOnly v-if="features.accounts">
    <AppButton
      v-if="!loggedIn"
      :to="signInHref"
      :variant="props.placement === 'header' ? 'brand' : 'outline'"
      size="sm"
      :class="
        props.placement === 'header'
          ? 'ml-1 h-10 border-0 px-4 text-[11px] tracking-[0.15em] transition-[height] duration-[var(--duration-slow)] ease-[var(--ease-ios)] in-data-compact:h-8'
          : ''
      "
    >
      Sign in
    </AppButton>
    <DropdownMenu v-else>
      <DropdownMenuTrigger as-child>
        <button
          v-haptic
          type="button"
          class="ios-press flex items-center gap-2 rounded-full text-left"
          :class="
            props.placement === 'header'
              ? 'ml-1 size-10 justify-center'
              : 'min-w-0 flex-1 p-1 pr-3 hover:bg-foreground/[0.05]'
          "
          :aria-label="`Account: ${name}`"
        >
          <span
            class="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-navy text-sm font-bold text-brand-aqua ring-1 ring-glass-border"
          >
            <img v-if="user?.avatar" :src="avatarUrl(user.avatar, 72)" alt="" class="size-full object-cover" />
            <span v-else aria-hidden="true">{{ initials }}</span>
          </span>
          <span v-if="props.placement === 'sidebar'" class="min-w-0 truncate text-sm">{{ name }}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        :align="props.placement === 'header' ? 'end' : 'start'"
        :side="props.placement === 'header' ? 'bottom' : 'top'"
        class="w-60 rounded-2xl p-1.5"
      >
        <DropdownMenuLabel class="flex flex-col gap-0.5 px-2.5 py-2">
          <span class="truncate font-regular">{{ name }}</span>
          <span v-if="user?.email" class="truncate text-xs font-normal text-muted-foreground">{{ user.email }}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem as-child class="rounded-xl px-2.5 py-2">
          <NuxtLink v-if="inWorkspace" to="/">
            <Icon name="lucide:arrow-left" class="size-4" />
            Back to SO-TIER
          </NuxtLink>
          <NuxtLink v-else to="/manage">
            <Icon name="lucide:layout-dashboard" class="size-4" />
            Your workspace
          </NuxtLink>
        </DropdownMenuItem>
        <DropdownMenuItem as-child class="rounded-xl px-2.5 py-2">
          <NuxtLink to="/manage/profile">
            <Icon name="lucide:user-round" class="size-4" />
            Profile
          </NuxtLink>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem class="rounded-xl px-2.5 py-2" :disabled="signingOut" @select="signOut">
          <Icon name="lucide:log-out" class="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <template #fallback>
      <span class="inline-block size-10" :class="props.placement === 'header' ? 'ml-1' : ''" aria-hidden="true" />
    </template>
  </ClientOnly>
</template>
