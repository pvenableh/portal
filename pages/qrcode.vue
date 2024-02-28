<template>
    <div class="min-h-[500px] flex items-center justify-center flex-col">
        <h2 class="tracking-widest font-bold">QR CODE GENERATOR</h2>
        <div class="my-6"><input type="text" v-model="value" placeholder="Enter a valid URL"
                class="rounded px-4 py-1 shadow" style="width:350px" disabled /></div>
        <div class="">
            <qrcode-vue ref="mySvg" :value="value" :size="350" :level="level" :render-as="renderAs" />
        </div>
        <button @click="exportSvgAsImage">Export SVG</button>
    </div>
</template>
<script setup lang="ts">
import QrcodeVue, { type Level, type RenderAs } from 'qrcode.vue'
const value = ref('https://portal-huestudios.vercel.app')
const level = ref<Level>('Q')
const renderAs = ref<RenderAs>('svg')

const mySvg = ref(null);

const exportSvgAsImage = () => {
    const svg = mySvg.value;

    // Check if the SVG element is available
    if (!svg) {
        console.error("SVG element not found");
        return;
    }

    // Serialize the SVG element to XML
    const serializer = new XMLSerializer();
    const svgXml = serializer.serializeToString(svg);

    // Create a temporary canvas element
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    // Create an Image object from the SVG XML
    const img = new Image();
    img.src = "data:image/svg+xml," + encodeURIComponent(svgXml);

    // Set canvas dimensions
    canvas.width = svg.width.baseVal.value;
    canvas.height = svg.height.baseVal.value;

    // Draw the SVG on the canvas
    img.onload = () => {
        ctx.drawImage(img, 0, 0);

        // Convert the canvas to a data URL (PNG format)
        const dataURL = canvas.toDataURL("image/png");

        // Create a temporary link element to trigger the download
        const a = document.createElement("a");
        a.href = dataURL;
        a.download = "svg_image.png";
        a.click();
    };
};
</script>