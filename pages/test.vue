<script setup>
import QRCode from 'qrcode';
import pica from 'pica';

const firstName = ref('Test');
const lastName = ref('Hoffman');
const title = ref('Digital Director');
const company = ref('Hue');
const phone = ref('305.727.4325');
const email = ref('contact@huestudios.company');
const website = ref('https://huestudios.company');
const linkedin = ref('https://www.linkedin.com/in/username');
const twitter = ref('https://twitter.com/username');
const instagram = ref('https://www.instagram.com/username');
const photo = ref('');
const photoType = ref('');
const qrCodeDataUrl = ref('');


const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = async (e) => {
            const image = new Image();
            image.src = e.target.result;
            await image.decode();
            photoType.value = file.type.split('/')[1].toUpperCase(); // Extract the image type (JPEG or PNG)
            if (image.width > 100 || image.height > 100) { // Resize to smaller dimensions
                const canvas = document.createElement('canvas');
                canvas.width = 100;
                canvas.height = 100;
                await pica().resize(image, canvas);
                const resizedDataUrl = canvas.toDataURL(file.type, 0.5); // Compress image
                photo.value = resizedDataUrl.split(',')[1]; // Extract base64 data
            } else {
                photo.value = e.target.result.split(',')[1]; // Extract base64 data
            }
        };
        reader.readAsDataURL(file);
    }
};

const generateQrCode = async () => {
    const vCard = `
BEGIN:VCARD
VERSION:3.0
N:${lastName.value};${firstName.value};;;
FN:${firstName.value} ${lastName.value}
TITLE:${title.value}

${photo.value ? `PHOTO;ENCODING=BASE64;${photoType.value}:${photo.value}` : ''}
END:VCARD
  `.trim();

    try {
        qrCodeDataUrl.value = await QRCode.toDataURL(vCard);
    } catch (err) {
        console.error(err);
    }
};
</script>
<template>
    <div>
        <div>
            <label>First Name:</label>
            <input v-model="firstName" placeholder="Enter first name" />
        </div>
        <div>
            <label>Last Name:</label>
            <input v-model="lastName" placeholder="Enter last name" />
        </div>
        <div>
            <label>Title:</label>
            <input v-model="title" placeholder="Enter title" />
        </div>
        <div>
            <label>Company:</label>
            <input v-model="company" placeholder="Enter company" />
        </div>
        <div>
            <label>Phone:</label>
            <input v-model="phone" placeholder="Enter phone number" />
        </div>
        <div>
            <label>Email:</label>
            <input v-model="email" placeholder="Enter email address" />
        </div>
        <div>
            <label>Website:</label>
            <input v-model="website" placeholder="Enter website URL" />
        </div>
        <div>
            <label>LinkedIn:</label>
            <input v-model="linkedin" placeholder="Enter LinkedIn profile URL" />
        </div>
        <div>
            <label>Instagram:</label>
            <input v-model="instagram" placeholder="Enter Instagram profile URL" />
        </div>
        <div>
            <label>Twitter:</label>
            <input v-model="twitter" placeholder="Enter Twitter profile URL" />
        </div>
        <div>
            <label>Photo:</label>
            <input type="file" @change="handleFileUpload" />
        </div>
        <button @click="generateQrCode">Generate QR Code</button>
        <div v-if="qrCodeDataUrl">
            <img :src="qrCodeDataUrl" alt="QR Code" />
        </div>
    </div>
</template>