<script setup lang="ts">
/**
 * ManageImportedItem: an event a connection imported, shown read-only in place of the form. Its values as text, and a
 * note saying where it is edited. A change made here would be overwritten by the next sync, so there is no form.
 *
 *   <ManageImportedItem kind="event" :values="item.values" :source="item.importedFrom" />
 *
 * `source` null (the connection can't be read, or was just removed) still reads sensibly: "another calendar".
 */
import type { ManageImportSource } from '#shared/types/manage'
import type { ManageKind } from '#shared/utils/manage'

const props = defineProps<{
  kind: ManageKind
  values: Record<string, unknown>
  source: ManageImportSource | null
}>()

const asset = useAssetUrl()
const name = computed(() => props.source?.name ?? 'another calendar')

/** Rich text as plain paragraphs: the stored HTML is already cleaned, but text is all this view needs. */
function plain(html: string): string {
  return html
    .replace(/<\/(p|li|h2|h3|blockquote)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function display(type: string, value: unknown, options?: { value: string; label: string }[]): string {
  if (value == null || value === '') return ''
  const text = String(value)
  if (type === 'date') {
    const d = new Date(`${text.slice(0, 10)}T12:00:00`)
    return Number.isNaN(d.getTime())
      ? text
      : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  }
  if (type === 'time') {
    const [h, m] = text.split(':').map(Number)
    if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return text
    return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }
  if (type === 'select') return options?.find((o) => o.value === text)?.label ?? text
  if (type === 'checkbox') return value ? 'Yes' : 'No'
  if (type === 'rich') return plain(text)
  return text
}

interface Row {
  name: string
  label: string
  type: string
  text: string
  image: string | null
}

const rows = computed<Row[]>(() =>
  KIND_FORM[props.kind].flatMap((f): Row[] => {
    if (f.type === 'audio') return []
    if (f.type === 'image') {
      return typeof props.values[f.name] === 'string' && props.values[f.name]
        ? [{ name: f.name, label: f.label, type: f.type, text: '', image: String(props.values[f.name]) }]
        : []
    }
    const text = display(f.type, props.values[f.name], f.options)
    return text ? [{ name: f.name, label: f.label, type: f.type, text, image: null }] : []
  }),
)
const isLink = (type: string) => type === 'url'
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex gap-3 rounded-[var(--radius-card)] bg-brand-aqua/10 p-4" role="note">
      <Icon name="lucide:calendar-sync" class="mt-0.5 size-5 shrink-0 text-accent-ink" aria-hidden="true" />
      <p class="text-sm">
        <span class="font-bold">Managed in {{ name }}.</span>
        Edit it there; the next sync brings the change in.
        <template v-if="props.source?.label">(Connection: {{ props.source.label }}.)</template>
      </p>
    </div>
    <dl class="ios-group">
      <div v-for="row in rows" :key="row.name" class="flex flex-col gap-1 px-4 py-3">
        <dt class="text-sm text-ink-muted">{{ row.label }}</dt>
        <dd v-if="row.image">
          <img :src="asset(row.image, 'medium')" alt="" class="max-h-56 rounded-xl object-cover" loading="lazy" />
        </dd>
        <dd v-else-if="isLink(row.type)" class="min-w-0">
          <a
            :href="row.text"
            target="_blank"
            rel="noopener noreferrer"
            class="break-all text-accent-ink underline underline-offset-2"
          >
            {{ row.text }}
          </a>
        </dd>
        <dd v-else class="whitespace-pre-line break-words">{{ row.text }}</dd>
      </div>
    </dl>
  </div>
</template>
