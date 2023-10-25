<script setup>
const TiogaEvents = ref([])
const events = await $fetch('/api/events').catch((error) => error.data)
console.log(events);
// TiogaEvents.value = events.map(item => ({
//       title: item.EventName,
//       description: item.Description,
//       start: item.StartTime,
//       end: item.EndTime,
//       contact: item.Contact,
//       contact_email: item.ContactEmail,
//       link: item.LinkUrl,
//       foreign_key: item.Id,
//     }))
</script>

<template>
    <div class="home relative mb-24 flex flex-col items-center justify-center">
        <h1 class="w-full text-center">Events</h1>
        <div class="w-full flex items-center justify-center flex-col max-w-xl px-8">
            <EventsCalendar />
        </div>
        <div v-for="(event, index) in events" :key="index" class="max-w-xl">
            <h1>{{ event.EventName }}</h1>
            <p>{{ event.StartTime }} - {{ event.EndTime }}</p>
        </div>
    </div>
</template>
<style lang="postcss">

</style>
