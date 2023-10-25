<script setup>
const props = defineProps({
    property: {
        type: Object,
        default: null,
    },
})
const attrs = computed(() => {
})
const date = ref(new Date())
const todaysEvents = ref([])
const selectedDay = ref(null)

const events = ref([
    {
        name: 'Event 1',
        details: 'Event 1 Details',
        date: new Date()
    },
    {
        name: 'Event 2',
        details: 'Event 2 Details',
        date: new Date()
    }
])

// function dayClicked(day) {
//     console.log('today ' + moment().format('YYYY-MM-DD'))
//     let date
//     if (!day) {
//         date = {
//             id: moment().format('YYYY-MM-DD'),
//             attributes: todaysEvents.value,
//             isToday: true,
//             date: new Date(),
//         }
//     } else {
//         date = day
//         console.log(day)
//     }

//     console.log(date)
//     selectedDay.value = date
// },
</script>
<template>
    <client-only>
        <h2>Calendar</h2>
        <VCalendar v-model="date" :attributes="attrs" class="flex flex-col items-center justify-center" :events="events" is-expanded  />
    </client-only>
</template>
<style lang="postcss">
.vc-container {
    max-width: 700px;

    border-radius: 0px;
    border: none !important;
    border-color: var(--white) !important;
    font-family: var(--body-font);
    background: none;
    width: 100%;

    @media (min-width: theme('screens.md')) {
    }

    .vc-pane-container {
        display: flex;
        justify-content: center;

        @media (min-width: theme('screens.md')) {}

        .vc-pane-layout {
            width: 100%;
            max-width: 1200px;

            @media (min-width: theme('screens.md')) {
                height: 600px !important;
            }

            .vc-weeks {
                height: 400px !important;

                @media (min-width: theme('screens.md')) {
                    height: 450px !important;
                }
            }
        }

        .vc-header {
            margin-bottom: 30px;
        }

        .vc-grid-container {
            width: 100%;
        }
    }

    .vc-arrows-container {
        max-width: 500px;
    }

    .vc-day {
        height: 60px !important;
    }

    .vc-title {
        text-transform: uppercase;
        letter-spacing: 0.35em;
        font-weight: 400;
    }

    .vc-popover {
        .vc-bar {
            background-color: red;
        }
    }

    .vc-dots {
        .vc-dot:nth-of-type(1) {
            opacity: 1;
        }

        .vc-dot:nth-of-type(2) {
            opacity: 0.95;
        }

        .vc-dot:nth-of-type(3) {
            opacity: 0.9;
        }

        .vc-dot:nth-of-type(4) {
            opacity: 0.85;
        }

        .vc-dot:nth-of-type(5) {
            opacity: 0.8;
        }

        .vc-dot:nth-of-type(6) {
            opacity: 0.75;
        }

        .vc-dot:nth-of-type(7) {
            opacity: 0.7;
        }

        .vc-dot:nth-of-type(8) {
            opacity: 0.65;
        }

        .vc-dot:nth-of-type(9) {
            opacity: 0.6;
        }

        .vc-dot:nth-of-type(10) {
            opacity: 0.55;
        }
    }
}

.selected-day {
    max-width: 600px;

    ul {
        list-style: disc;

        .selected-day-event {
            list-style-type: disc;

            h5 {
                position: relative;
                font-size: 13px;
                padding-left: 12px;
                margin-bottom: 5px;
            }

            h5:before {
                content: '';
                width: 5px;
                position: absolute;
                left: 0px;
                top: 5px;
                height: 10px;
                background: var(--blue);
            }
        }
    }
}</style>