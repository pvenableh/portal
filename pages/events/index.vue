<script setup>
const { $directus, $readItems } = useNuxtApp()

const { data: events } = await useAsyncData('events', () => {
    return $directus.request(
        $readItems('events', {
            fields: ['*,partner.*'],
            filter: {
                status: {
                    _eq: 'published',
                },
                // date: {
                //     _gte: new Date().toISOString().split('T')[0],
                // },
            },
            sort: ['start'],
            limit: 500,
        })
    )
})

function formatDate(date) {
    // console.log(useDateFormat(date.replace(/-/g, '\/'), 'dddd, MMM D, YYYY'))
    // console.log(date + ' - ' + new Date(date.replace(/-/g, '\/')).toLocaleDateString('en-us', { weekday: "long", year: "numeric", month: "short", day: "numeric" }))
    return new Date(date.replace(/-/g, '\/')).toLocaleDateString('en-us', { weekday: "long", year: "numeric", month: "short", day: "numeric" });
}

const panel = ref('calendar')
const previousPanelKey = ref(1)
const animateName = ref('slide-right')
function changePanel(newPanel, key) {
    if (previousPanelKey.value < key) {
        animateName.value = 'slide-left'
    } else {
        animateName.value = 'slide-right'
    }
    previousPanelKey.value = key;
    panel.value = newPanel;
}
</script>

<template>
    <div class="relative mb-24 flex flex-col items-center justify-center events">
        <h1 class="uppercase page__title">Events</h1>
        <h5 class="page__subtitle">Business / Economic Development / Arts + Cultural + Music / Athletic + Sports</h5>
        <p class="page__intro"><span class="font-bold py-1 px-2" style="background: var(--cyan2)">{{ events.length }}+</span> Regional Events from <span class="font-bold py-1 px-2" style="background: var(--cyan2)">4+</span> Partners</p>

        <div class="w-full max-w-xl events__nav">
            <div @click.prevent="changePanel('calendar', 1)" class="events__nav-item justify-start"
                :class="{ 'active': panel === 'calendar' }">
                <h5>Calendar</h5>
            </div>
            <div @click.prevent="changePanel('list', 2)" class="events__nav-item justify-center"
                :class="{ 'active': panel === 'list' }">
                <h5>List</h5>
            </div>

        </div>
        <div class="events__container">
            <transition :name="animateName" mode="out-in" class="relative transition-container">
                <div v-if="panel === 'calendar'" key="1" class="w-full flex items-center justify-center flex-col">
                    <EventsCalendar :events="events" />
                </div>
                <div v-else-if="panel === 'list'" key="2" class="w-full flex items-center justify-center flex-col">
                    <div v-for="(event, index) in events" :key="index" class="shadow-lg border-1 mb-12 p-4 w-full">
                        <h1 v-if="event.title" class="mb-4 uppercase leading-4">{{ event.title }}</h1>
                        <h2 class="uppercase text-xs tracking-wide ">{{ formatDate(event.date) }}</h2>
                        <h3 v-if="event.partner" class="uppercase text-xs tracking-wide font-bold"><span
                                class="font-body opacity-50">Partner: </span>{{ event.partner.partner }}</h3>

                        <div v-if="event.content" v-html="event.content.rendered" class="text-xs my-2"></div>
                        <div v-if="event.description" v-html="event.description" class="text-xs my-2"></div>
                        <div v-if="event.registration_url || event.link"
                            class="flex items-center justify-center flex-row border-t pt-4 mt-4">
                            <a v-if="event.link" :href="event.link" target="_blank"
                                class="flex-grow text-center  uppercase text-xs tracking-wide">Event
                                Details
                                <UIcon name="i-mdi-light-information inline-block -mb-[2px]" />
                            </a>
                            <a v-if="event.registration_url" :href="event.registration_url" target="_blank"
                                class="flex-grow text-center uppercase text-xs tracking-wide">Register Online
                                <UIcon name="i-mdi-light-clipboard-plus inline-block -mb-[2px]" />
                            </a>

                        </div>
                    </div>
                </div>
            </transition>
        </div>

    </div>
</template>
<style lang="css">
/* .page {
    &__title {
        font-size: 2rem;
        line-height: 1.2;
        border-bottom: thin solid var(--black);
        max-width: 800px;
        @apply w-full text-center tracking-wider mb-4 pb-4 mt-12;
    }

    &__subtitle {
        font-size: 12px;
        font-weight: 400;
        max-width: 800px;
        @apply uppercase w-full text-center tracking-wider pb-4 mb-4;
    }

    &__intro {
        font-size: 12px;
        font-weight: 400;
        max-width: 800px;
        @apply uppercase tracking-wider mb-8;
    }
} */

.events {
    &__nav {
        @apply flex flex-row justify-around items-center mb-8;

        &-item {
            opacity: 0.5;
            transition: all .3s var(--curve);

            @apply tracking-wider uppercase cursor-pointer mb-2 w-1/2 flex items-center relative;

            h5 {
                width: 80%;
                font-size: 10px;
                @apply text-center;
            }
        }

        .events__nav-item::after {
            content: '';
            display: block;
            width: 0%;
            height: 1px;
            bottom: -5px;
            left: 50%;
            background: var(--grey);
            transition: all .3s var(--curve);
            transform-origin: center;
            @apply absolute;
        }

        .events__nav-item.active {
            opacity: 1;
        }

        .events__nav-item:hover {
            opacity: 1;
        }

        .events__nav-item:hover::after,
        .events__nav-item.active::after {
            width: 80%;
            left: 10%;
        }

        .events__nav-item:nth-of-type(1):hover::after,
        .events__nav-item:nth-of-type(1).active::after {
            width: 80%;
            left: 0%;
        }

        .events__nav-item:nth-of-type(2):hover::after,
        .events__nav-item:nth-of-type(2).active::after {
            width: 80%;
            left: 10%;
        }

    }

    &__container {
        @apply flex flex-col justify-center items-center w-full;

        @media (min-width: theme('screens.md')) {}

        @media (min-width: theme('screens.md')) {}
    }

    .transition-container {

        @apply max-w-xl;
    }

    &__panel {

        @apply w-full max-w-xl;

    }
}
</style>
