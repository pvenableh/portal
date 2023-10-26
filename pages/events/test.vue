<script setup>
</script>

<template>
    <div class="home relative mb-24 flex flex-col items-center justify-center">
        <h1 class="w-full text-center">Events</h1>
        <div class="w-full flex items-center justify-center flex-col max-w-2xl px-8">
            <EventsCalendar :events="events" />
        </div>
    </div>
</template>
<style lang="postcss">

</style>
