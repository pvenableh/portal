export default defineEventHandler(async (event) =>
{
  // const { data } = await $fetch('https://secure2.chambermaster.com/api/associations(2820)/events/details', {
  //   headers: {
  //       'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
  //   }
  // });

  const { data } = await $fetch('https://visitchenango.com/wp-json/wp/v2/tribe_events');

  return data;
});