<script setup lang="ts">
import { Input } from '~/components/ui/input'
const mode = ref<'url' | 'vcard'>('url')
const inputValue = ref('https://so-tier.com')
const trimmedValue = computed(() => trimUrl(inputValue.value))
const qrCodeRef = ref<{ $el: SVGElement } | null>(null)
const scaleFactor = ref(1)
const fgColor = ref('#000000') // Default black
const bgColor = ref('#ffffff') // Default white

const vCardData = ref({
  firstName: '',
  lastName: '',
  title: '',
  phone: '',
  email: '',
  company: '',
  imageUrl: 'https://admin.huestudios.company/assets/cf9d5f4f-9a30-418d-b48e-acb037c3c2c9?key=email-small',
})

function trimUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').toLowerCase()
}

function handleImageError(event: Event) {
  const img = event.target as HTMLImageElement
  img.style.display = 'none'
  vCardData.value.imageUrl = '' // Clear the URL if image fails to load
}

function generateVCardString(): string {
  const data = vCardData.value
  let vCard = `BEGIN:VCARD
VERSION:3.0
N:${data.lastName};${data.firstName};;;
FN:${data.firstName} ${data.lastName}
TITLE:${data.title}
TEL:${data.phone}
EMAIL:${data.email}
ORG:${data.company}`

  if (data.imageUrl) {
    vCard += `\nPHOTO:${data.imageUrl}`
  }

  vCard += '\nEND:VCARD'

  return vCard.trim()
}

// Computed property for QR code value
const qrValue = computed(() => {
  if (mode.value === 'url') {
    return inputValue.value
  } else {
    return generateVCardString()
  }
})

const exportSvgAsPng = async () => {
  if (!qrCodeRef.value) return

  try {
    // Get the SVG element
    const svgElement = qrCodeRef.value.$el

    // Create a canvas element
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    // Get original SVG dimensions
    const svgRect = svgElement.getBoundingClientRect()
    const scale = Number(scaleFactor.value)

    // Set canvas size with scale factor
    canvas.width = svgRect.width * scale
    canvas.height = svgRect.height * scale

    // Convert SVG to data URL
    const svgData = new XMLSerializer().serializeToString(svgElement)
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
    const DOMURL = window.URL || window.webkitURL || window
    const url = DOMURL.createObjectURL(svgBlob)

    // Create image from SVG
    const img = new Image()

    img.onload = () => {
      // Draw image to canvas at larger size
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)
      DOMURL.revokeObjectURL(url)

      // Convert canvas to PNG and trigger download
      const pngUrl = canvas.toDataURL('image/png')
      const downloadLink = document.createElement('a')
      downloadLink.href = pngUrl
      downloadLink.download = `${trimmedValue.value}-qrcode-${scale}x.png`
      document.body.appendChild(downloadLink)
      downloadLink.click()
      document.body.removeChild(downloadLink)
    }

    img.src = url
  } catch (error) {
    console.error('Error exporting PNG:', error)
  }
}
</script>
<template>
  <div class="min-h-[500px] w-full flex items-center justify-center flex-col">
    <h2 class="tracking-widest font-bold">QR CODE GENERATOR</h2>
    <div class="my-6">
      <label for="mode" class="text-xs mr-1">TYPE:</label>
      <select id="mode" v-model="mode" class="rounded px-4 py-1 shadow">
        <option value="url">URL</option>
        <option value="vcard">vCard</option>
      </select>
    </div>
    <div v-if="mode === 'url'" class="flex flex-row items-center justify-center my-6">
      <label for="url" class="text-xs mr-1">URL:</label>
      <input
        id="url"
        v-model="inputValue"
        type="text"
        placeholder="Enter a valid URL"
        class="rounded px-4 py-1 shadow"
      />
    </div>
    <div v-else class="my-6 grid gap-3 grid-cols-2" style="width: 100%; max-width: 400px">
      <Input v-model="vCardData.firstName" type="text" placeholder="First Name" />
      <Input v-model="vCardData.lastName" type="text" placeholder="Last Name" />
      <Input v-model="vCardData.title" type="text" placeholder="Title" />
      <Input v-model="vCardData.phone" type="text" placeholder="Phone" />
      <Input v-model="vCardData.email" type="text" placeholder="Email" />
      <Input v-model="vCardData.company" type="text" placeholder="Company" />
      <!-- Image URL input -->
      <div class="flex flex-col gap-2">
        <label class="text-sm text-gray-600">Profile Image URL (optional)</label>
        <input
          v-model="vCardData.imageUrl"
          type="url"
          placeholder="https://example.com/photo.jpg"
          class="rounded px-4 py-1 shadow"
        />
        <p class="text-xs text-gray-500">Enter a public URL to your profile image</p>

        <!-- Image preview -->
        <img
          v-if="vCardData.imageUrl"
          :src="vCardData.imageUrl"
          class="w-16 h-16 object-cover rounded mt-2"
          @error="handleImageError"
        />
      </div>
    </div>
    <div>
      <Qrcode
        ref="qrCodeRef"
        style="width: 100%; max-width: 400px; min-width: 350px"
        :color="fgColor"
        :background="bgColor"
        :value="qrValue"
        pixel-style="rounded"
        marker-inner-style="rounded"
        marker-style="rounded"
      />
    </div>
    <div class="flex flex-row flex-wrap gap-4 items-center justify-center mt-6">
      <div class="flex flex-row items-center uppercase tracking-wide">
        <label for="fgColor" class="text-xs mr-1">QR Color:</label>
        <input id="fgColor" v-model="fgColor" type="color" class="w-16 h-8 rounded" />
      </div>
      <div class="flex items-center text-xs">
        <label for="scaleFactorSelect" class="uppercase tracking-wide mr-1">Export size:</label>
        <select
          id="scaleFactorSelect"
          v-model="scaleFactor"
          class="rounded px-2 py-1 border border-gray-300 uppercase tracking-wide text-xs"
        >
          <option value="1">1x (Original)</option>
          <option value="2">2x</option>
          <!-- <option value="3">3x</option>
          <option value="4">4x</option> -->
        </select>
      </div>
      <div class="w-full flex items-center justify-center">
        <AppButton class="mt-4" @click="exportSvgAsPng">Export PNG</AppButton>
      </div>
    </div>
  </div>
</template>
