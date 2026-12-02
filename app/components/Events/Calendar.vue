<script setup>
const props = defineProps({
  events: {
    type: Array,
    default: null,
  },
})
function formatTime(time) {
  if (time) {
    const [hours, minutes] = time.split(':')
    const date = new Date()
    date.setHours(Number(hours), Number(minutes))
    return date.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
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
const todaysEvents = ref([]);
const selectedDate = ref(null);


function dayClicked(day) {
  // console.log(destructureDate(day.date))
  // console.log(getFriendlyDate(date.value))
  selectedDate.value = destructureDate(day.date)
  todaysEvents.value = day.attributes

}
onMounted(() => {
  // Get today's date
  const today = new Date();
  // Find events for today
  const todayEvents = props.events.filter(event => {
    const eventDate = new Date(event.date.replace(/-/g, '/'));
    return (
      eventDate.getDate() === today.getDate() &&
      eventDate.getMonth() === today.getMonth() &&
      eventDate.getFullYear() === today.getFullYear()
    );
  });
  // Assign today's events to todaysEvents and format them
  todaysEvents.value = todayEvents.map(event => ({
    ...event,
    customData: {
      title: event.title,
      time: event.time,
      description: event.description,
      link: event.link,
      partner: event.partner,
    },
  }));
});
</script>
<template>
  <div class="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center">
    <client-only>
      <VCalendar :model-value="date" :attributes="attrs" class="flex flex-col items-center justify-center max-w-xl"
        :events="events" is-expanded @update:model-value="date = $event" @dayclick="dayClicked"
        :min-date="new Date()" />
    </client-only>
    <div class="max-w-xl px-4 selected-day">
      <h3 class="w-full text-sm font-bold uppercase selected-day__title">
        <span v-if="selectedDate">{{ selectedDate.dayName + ' ' + selectedDate.monthName + ' ' +
        selectedDate.day + ', ' + selectedDate.year }}</span><span v-else>Today's</span> Events
      </h3>
      <div v-if="!todaysEvents.length" class="text-sm text-gray-500">No events scheduled for this day</div>
      <div v-for="(event, index) in todaysEvents" :key="index" class="selected-day-event">

        <h5 class="selected-day-event__title" v-if="event?.customData?.title"><span
            class="rounded-full inline-block bg-slate-500 h-3 w-3 badge"></span>
          {{
        event?.customData?.title }}</h5>
        <h5 v-if="event?.customData?.time" class="selected-day-event__subtitle"><span class="opacity-30">Time:</span> {{
        formatTime(event?.customData?.time)
      }}</h5>

        <div v-if="event?.customData?.description" v-html="truncateString(event?.customData?.description, 140)"
          class="selected-day-event__description"></div>
        <UButton v-if="event?.customData?.link" :to="event.customData.link" target="_blank"
          icon="i-heroicons-arrow-right" size="xs" color="gray" variant="outline" label="Event Details" :trailing="true"
          :ui="{ rounded: 'rounded-full' }" class="uppercase font-bold px-4 my-2" />
        <UButton v-else-if="event?.customData?.partner?.website" :to="event?.customData?.partner?.website"
          target="_blank" icon="i-heroicons-arrow-right" size="xs" color="gray" variant="outline"
          label="View Partner Website" :trailing="true" :ui="{ rounded: 'rounded-full' }"
          class="uppercase font-bold px-4 my-2" />
      </div>

    </div>
  </div>
</template>
<style>
.vc-container {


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

  @media (min-width: theme('screens.md')) {
    width: 500px;
  }

  &__title {
    border-bottom: 1px solid var(--cyan2);
    @apply mb-4;
  }

  &-event {
    @apply my-2;

    &__title {

      font-size: 14px;
      @apply uppercase tracking-wide font-bold;

      .badge {
        background: var(--cyan2);
      }
    }

    &__subtitle {
      font-size: 10px;
      margin-bottom: 5px;
      @apply uppercase tracking-wide font-bold;
    }

    &__description {

      font-size: 10px !important;

      p,
      span,
      ul,
      ol,
      li {
        font-size: 10px !important;
        font-weight: normal !important;
        font-family: var(--body-font) !important;
      }
    }
  }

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
