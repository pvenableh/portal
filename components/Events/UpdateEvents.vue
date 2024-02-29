<script setup>
const { $directus, $readItems, $createItem } = useNuxtApp()
const props = defineProps({
    events: {
        type: Array,
        default: null,
    },
})
const partnerEvents = await $fetch('/api/events').catch((error) => error.data)


const newEvents = partnerEvents.filter(obj1 =>
    !props.events.some(obj2 => obj2.foreign_key === obj1.foreign_key.toString() && obj2.partner.id === obj1.partner)
);

async function createEvent(data) {
    const result = await $directus.request($createItem('events', data));
    console.log("creating event")
    console.log(result);
}
async function updateEvents() {
    // console.log(newEvents)
    // const result = await $directus.request($createItem('events', newEvents[0]));
    // console.log(result);
    const result = await newEvents.map(createEvent)
    // console.log(result)
}
</script>
<template>
    <button @click="updateEvents">Update Events</button>
</template>
<style lang="postcss"></style>