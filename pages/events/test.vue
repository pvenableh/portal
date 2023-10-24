<script setup>

const responseData = ref(null);

// Define a function to make the fetch request
const fetchData = async () => {
    // Define your custom headers
    const customHeaders = {
        'Access-Control-Allow-Headers': 'Origin, Content-Type, X-ApiKey',
        'Access-Control-Allow-Origin': '*',
        'Accept': '*/*',
        'Content-Type': 'application/json',
        'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
    };

    // Build the URL and options for the fetch request
    const apiUrl = 'https://secure2.chambermaster.com/api/associations(2820)/events/details?$orderby=StartTime';
    const requestOptions = {
        method: 'GET',
        headers: {
            'Access-Control-Allow-Headers': 'Origin, Content-Type, X-ApiKey',
            'Access-Control-Allow-Origin': '*',
            'Accept': '*/*',
            'Content-Type': 'application/json',
            'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
        }
    };

    try {
        const response = await fetch(apiUrl, requestOptions);
        console.log(response)
        if (response.ok) {
            console.log(response)
            responseData.value = await response.json();
        } else {
            console.error('Request failed with status:', response.status);
        }
    } catch (error) {
        console.error('Error:', error);
    }
};

// Call the fetchData function when the component is mounted
onMounted(() => {
    fetchData();
});




</script>

<template>
    <div class="home relative mb-24 flex flex-col items-center justify-center">
        <h1>Events</h1>
        <div class="flex items-center justify-center flex-col max-w-xl px-8">
            {{ responseData }}
        </div>
    </div>
</template>
<style lang="postcss"></style>
