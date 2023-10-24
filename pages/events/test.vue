<script setup>

const responseData = ref(null);

// Define a function to make the fetch request
const fetchData = async () => {
    const customHeaders = {
        'Accept': '*/*',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
        'Connection': 'keep-alive',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referrer': 'https://portal-huestudios.vercel.app',
        'X-ApiKey': '1e07dc03-5438-47c5-829e-1112f6ae9597'
    };

    const requestOptions = {
        headers: customHeaders
    };

    try {
        const response = await fetch('https://secure2.chambermaster.com/api/associations(2635)/events/details', requestOptions);
        console.log(response)
    } catch (error) {
        console.error('Error:', error);
    }
};
onMounted(() => {
    fetchData();
});

// const url = 'https://secure2.chambermaster.com/api/associations(2635)/events/details';
// const options = {
// 	method: 'GET',
// 	headers: {
//         'Access-Control-Allow-Origin': '*',
//         'Access-Control-Allow-Headers': '*',
//         'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
// 		'X-ApiKey': '1e07dc03-5438-47c5-829e-1112f6ae9597'
// 	}
// };

// try {
// 	const response = await fetch(url, options);
// 	// const result = await response;
// 	console.log(response);
// } catch (error) {
// 	console.error(error);
// }


</script>

<template>
    <div class="home relative mb-24 flex flex-col items-center justify-center">
        <h1>Events</h1>
        <div class="flex items-center justify-center flex-col max-w-xl px-8">

        </div>
    </div>
</template>
<style lang="postcss"></style>
