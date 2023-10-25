export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  return fetch('https://secure2.chambermaster.com/api/associations(2820)/events/details?$orderby=StartTime', {
    headers: {
        'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
    }
  })
  .then(response => response.json())
  .then(data => data.filter(item => item.Status === 2))
  .then(data2 => {
      return data2
    })
  .catch(error => {
    return {
      error
    }
  })
})

