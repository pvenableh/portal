<script setup lang="ts">
// /manage/join?t=<token>: accept a partner invitation sent from /manage/people. Signed-out visitors are sent to sign in
// first (the layer's middleware keeps ?t= in the redirect); it only works for the email it was sent to.
import { toast } from 'vue-sonner'

// The frame (pages/manage.vue) leaves out the workspace navigation here.
definePageMeta({ manageNav: false })

useSeoMeta({ title: 'Join your organization', robots: 'noindex' })

const route = useRoute()
const token = computed(() => (typeof route.query.t === 'string' ? route.query.t : ''))
const { data: preview, error } = await useFetch<{ partner: string; role: string; matches: boolean; email: string }>(
  '/api/manage/join',
  {
    key: `manage-join-${token.value.slice(-12)}`,
    query: { t: token },
  },
)
const { refresh } = await useManage()
const busy = ref(false)
const failed = ref<string | null>(null)

async function accept() {
  busy.value = true
  failed.value = null
  try {
    const res = await $fetch<{ partner: number }>('/api/manage/join', { method: 'POST', body: { t: token.value } })
    await refresh()
    toast.success(`You can now manage ${preview.value?.partner}.`)
    await navigateTo(`/manage/partner/${res.partner}`, { replace: true })
  } catch (err) {
    failed.value = manageError(err).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <ManagePage class="mx-auto max-w-lg">
    <ManageTitle :title="preview ? `Manage ${preview.partner}` : 'Invitation'" />
    <div class="card-surface flex flex-col gap-4 p-5">
      <template v-if="preview">
        <p v-if="preview.matches">
          You’ve been invited to look after
          <strong>{{ preview.partner }}</strong>
          on SO-TIER as {{ preview.role === 'owner' ? 'an owner' : 'an editor' }}.
        </p>
        <p v-else>
          This invitation is for
          <strong>{{ preview.email }}</strong>
          . Sign out and sign in (or create an account) with that email to accept it.
        </p>
        <p v-if="failed" class="text-sm text-destructive" role="alert">{{ failed }}</p>
        <AppButton v-if="preview.matches" variant="brand" size="default" :disabled="busy" @click="accept">
          <Icon v-if="busy" name="lucide:loader-circle" class="size-4 animate-spin" />
          Accept
        </AppButton>
      </template>
      <p v-else class="text-destructive" role="alert">
        {{ manageError(error, 'This invitation link is invalid or has expired.').message }}
      </p>
    </div>
  </ManagePage>
</template>
