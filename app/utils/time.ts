const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const monthsAbbr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Splits a date into the parts the events calendar prints ("Friday Jul 5, 2026"). */
export function destructureDate(date: Date | string) {
  const d = new Date(date)
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
    second: d.getSeconds(),
    dayName: days[d.getDay()] ?? '',
    monthName: monthsAbbr[d.getMonth()] ?? '',
  }
}
