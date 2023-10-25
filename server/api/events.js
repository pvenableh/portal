export default defineEventHandler((event) => {
  return fetch('https://secure2.chambermaster.com/api/associations(2820)/events/details?$orderby=StartTime', {
    headers: {
        'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
    }
  })
  .then(response => {
    console.log(response)
    return response.json()
  })
  .then(data2 => {
    // console.log(data.data.filter(item => item.Status === 2))
    // const filteredData = data.data.filter(item => item.Status === 2); 

    return {
      data2
    }
  })
  .catch(error => {
    return {
      error
    }
  })

})

  // const response = fetch('https://secure2.chambermaster.com/api/associations(2820)/events/details?$orderby=StartTime', {
  //   headers: {
  //       'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
  //   }
  // })
  // if (!response.ok) {
  //   throw new Error('Network response was not ok');
  // }

  // const data = response.data.filter(item => item.Status === 2);
  // return data.json();

// return fetch('https://secure2.chambermaster.com/api/associations(2820)/events/details?$orderby=StartTime', {
//   .then(response => response.json())
//   .then(data => {
//     return {
//       data
//     }
//   })
//   .catch(error => {
//     return {
//       error
//     }
//   })
