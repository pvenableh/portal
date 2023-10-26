<script setup>
const props = defineProps({
    events: {
        type: Array,
        default: null,
    },
})
function formatTime(time) {
    if (time) {
        const [hours, minutes] = time.split(':');
        const date = new Date();
        date.setHours(Number(hours), Number(minutes));
        return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    }
}
const attrs = computed(() => {
    return props.events.map((t) => ({
        key: `event.${t.id}`,
        // bar: {
        //   style: {
        //     backgroundColor: '#1effbc'
        //   }
        // },
        dates: new Date(t.date.replace(/-/g, '\/')),
        highlight: {
            color: '#00ffff',
            style: {
                backgroundColor: '#00ffff',
            },
        },
        dot: {
            style: {
                backgroundColor: '#013e51',
            },
        },
        popover: {
            label: t.title + ' @ ' + formatTime(t.time),
            labelClass: 'uppercase testClass',
        },
        customData: t,
    }))
})
const date = ref(new Date())
const todaysEvents = ref([])
const selectedDay = ref(null)

function dayClicked(day) {
    console.log(day)
    let date
    if (!day) {
        date = {
            attributes: todaysEvents.value,
            isToday: true,
            date: new Date(),
        }
    } else {
        date = day
        console.log(day)
    }

    console.log(date)
    selectedDay.value = date
}
</script>
<template>

        <client-only>
            <VCalendar v-model="date" :attributes="attrs" class="flex flex-col items-center justify-center" :events="events" is-expanded />
        </client-only>
        <!-- <transition enter-active-class="uk-animation-slide-left uk-animation-fast"
            leave-active-class="uk-animation-slide-left-small uk-animation-reverse uk-animation-fast" mode="out-in">
            <div v-if="selectedDay" class="hidden lg:inline-block p-8 selected-day">
                <h5 class="green mb-3 uppercase tracking-widest">
                    {{ selectedDay.date }}
                </h5>
                <transition enter-active-class="uk-animation-slide-left uk-animation-fast"
                    leave-active-class="uk-animation-slide-left-small uk-animation-reverse uk-animation-fast" mode="out-in">
                    <ul v-if="selectedDay.attributes.length > 0">
                        <li v-for="attr in selectedDay.attributes" :key="attr.key"
                            class="flex justify-start items-start selected-day-event">
                            <div class="selected-day-event-header">
                                <h5 class="uppercase bold">
                                    {{ attr.customData.summary }} @
                                    {{ formatTime(attr.customData.start.dateTime) }}
                                    <span v-if="attr.customData.end.dateTime">- {{ formatTime(attr.customData.end.dateTime)
                                    }}</span>
                                </h5>
                                <div v-if="attr.customData.location">
                                    <p>{{ attr.customData.location }}</p>
                                </div>
                            </div>
                        </li>
                    </ul>
                    <p v-else class="navy uppercase text-xs">
                        There are no events scheduled for this day.
                    </p>
                </transition>
            </div>
            <div v-else class="hidden lg:inline-block p-8 selected-day">
                <p class="text-center navy uppercase text-xs">
                    Select a day on the calendar to view scheduled events for that
                    day.
                </p>
            </div>
        </transition> -->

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

    @media (min-width: theme('screens.md')) {}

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
}
</style>