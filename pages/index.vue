<script setup>
const url = 'https://forward-reverse-geocoding.p.rapidapi.com/v1/forward?format=json&street=34%20West%2013th%20Street&city=New%20York%20City&state=NY&postalcode=10011&country=USA&accept-language=en&polygon_threshold=0.0';
const options = {
	method: 'GET',
	headers: {
		'X-RapidAPI-Key': '8afbda509cmshb52a7b24db7e915p1f9147jsn164f073a44f3',
		'X-RapidAPI-Host': 'forward-reverse-geocoding.p.rapidapi.com'
	}
};

try {
	const response = await fetch(url, options);
	const result = await response.text();
	console.log(result.lat);
} catch (error) {
	console.error(error);
}
</script>

<template>
  <div class="home relative mb-24 flex flex-col items-center justify-center">
    <nuxt-link to="/investments">Investment</nuxt-link>
  </div>
</template>
<style lang="postcss"></style>
