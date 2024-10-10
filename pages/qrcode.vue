<template>
    <div class="min-h-[500px] flex items-center justify-center flex-col">
        <h2 class="tracking-widest font-bold">QR CODE GENERATOR</h2>
        <div class="my-6"><input type="text" v-model="value" placeholder="Enter a valid URL"
                class="rounded px-4 py-1 shadow" style="width:350px" /></div>
        <div class="">
            <qrcode-vue ref="qrCodeRef" :value="value" :size="350" level="Q" render-as="svg" />
        </div>
        <UButton color="gray" variant="outline" class="uppercase tracking-wide m-12" @click="exportSvgAsPng">Export
            SVG
        </UButton>
    </div>
</template>
<script setup lang="ts">
import QrcodeVue from 'qrcode.vue'
const value = ref('https://portal-huestudios.vercel.app')
const qrCodeRef = ref()

const exportSvgAsPng = async () => {
    if (!qrCodeRef.value) return

    try {
        // Get the SVG element
        const svgElement = qrCodeRef.value.$el

        // Create a canvas element
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        // Set canvas size to match SVG
        const svgRect = svgElement.getBoundingClientRect()
        canvas.width = svgRect.width
        canvas.height = svgRect.height

        // Convert SVG to data URL
        const svgData = new XMLSerializer().serializeToString(svgElement)
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
        const DOMURL = window.URL || window.webkitURL || window
        const url = DOMURL.createObjectURL(svgBlob)

        // Create image from SVG
        const img = new Image()
        img.onload = () => {
            // Draw image to canvas
            ctx?.drawImage(img, 0, 0)
            DOMURL.revokeObjectURL(url)

            // Convert canvas to PNG and trigger download
            const pngUrl = canvas.toDataURL('image/png')
            const downloadLink = document.createElement('a')
            downloadLink.href = pngUrl
            downloadLink.download = 'qrcode.png'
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