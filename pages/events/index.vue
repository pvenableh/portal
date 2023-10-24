<script setup>
const url = 'https://secure2.chambermaster.com/api/associations(2635)/events/details';
const options = {
	method: 'GET',
	headers: {
		'X-ApiKey': '1e07dc03-5438-47c5-829e-1112f6ae9597'
	}
};

try {
	const response = await fetch(url, options);
	const result = await response;
	console.log(result);
} catch (error) {
	console.error(error);
}

const events = ref([]);

const fetchEvents = async (apiUrl, headers) => {
    try {
        if(headers){
            const response = await fetch(apiUrl, headers); 
        } else {
            const response = await fetch(apiUrl);
        }
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching data:', error);
        return [];
    }
};

function formatDate(date) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(date).toLocaleDateString('en-US', options);
}

onMounted(async () => {
    // Portal Events
    const apiUrl1 = 'https://manage.so-tier.com/items/events';
    // Chenango Events
    const apiUrl2 = 'https://visitchenango.com/wp-json/wp/v2/tribe_events';
    // Otsego Events
    const apiUrl3 = 'https://secure2.chambermaster.com/api/associations(2635)/events/details';

    const [data1, data2] = await Promise.all([
        fetchEvents(apiUrl1),
        fetchEvents(apiUrl2),
        // fetchEvents(apiUrl3, {'X-ApiKey': '1e07dc03-5438-47c5-829e-1112f6ae9597'}),
    ]);
    // console.log(data3)
    // Combine the data from different endpoints into a single array
    events.value = [...data1.data, ...data2];

    // Sort the events by date
    events.value.sort((a, b) => new Date(a.date) - new Date(b.date));
});

</script>

<template>
    <div class="home relative mb-24 flex flex-col items-center justify-center">
        <h1>Events</h1>
        <div class="flex items-center justify-center flex-col max-w-xl px-8">
            <div v-for="(event, index) in events" :key="index" class="shadow bt-1 border-b-1 mb-12 p-4 w-full">
                <h2 class="uppercase text-xs tracking-wide">{{ formatDate(event.date) }}</h2>
                <h1 v-if="event.title"><span v-if="event.title.rendered">{{ event.title.rendered }}</span><span v-else>{{ event.title }}</span></h1>
                <div v-if="event.content" v-html="event.content.rendered" class="text-xs my-2"></div>
                <div v-if="event.description" v-html="event.description" class="text-xs my-2"></div>
                <a v-if="event.link" :href="event.link" target="_blank" class="uppercase text-xs tracking-wide">Event Details</a>
            </div>
        </div>
    </div>
</template>
<style lang="postcss"></style>
