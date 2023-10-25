<script setup>

// const responseData = ref(null);

// // Define a function to make the fetch request
// const fetchData = async () => {
//     // Define your custom headers
//     const customHeaders = {
//         'Access-Control-Allow-Headers': 'Origin, Content-Type, X-ApiKey',
//         'Access-Control-Allow-Origin': '*',
//         'Accept': '*/*',
//         'Content-Type': 'application/json',
//         'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
//     };

//     // Build the URL and options for the fetch request
//     const apiUrl = 'https://secure2.chambermaster.com/api/associations(1313)/events/details';
//     const requestOptions = {
//         method: 'GET',
//         headers: {
//             'X-ApiKey': '283282da-dbb7-41c8-9589-e2c5253f3d9f',
//             'client-id': '1313'
//         }
//     };

//     try {
//         const response = await fetch(apiUrl, requestOptions);
//         console.log(response)
//         if (response.ok) {
//             console.log(response)
//             responseData.value = await response.json();
//         } else {
//             console.error('Request failed with status:', response.status);
//         }
//     } catch (error) {
//         console.error('Error:', error);
//     }
// };

// // Call the fetchData function when the component is mounted
// onMounted(() => {
//     fetchData();
// });

// const { data: get_events } = await asyncFetch('/api/events');
const events = await $fetch('/api/events').catch((error) => error.data)
console.log(events);
</script>

<template>
    <div class="home relative mb-24 flex flex-col items-center justify-center">
        <h1 class="w-full text-center">Events</h1>
        <div class="w-full flex items-center justify-center flex-col max-w-xl px-8">
            <EventsCalendar />
        </div>
        <div v-for="(event, index) in events.data" :key="index" class="max-w-xl">
            <h1>{{ event.EventName }}</h1>
            <p>{{ event.StartTime }} - {{ event.EndTime }}</p>
        </div>
    </div>
</template>
<style lang="postcss">

</style>
