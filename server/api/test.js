export default defineEventHandler(async (event) => {
  //Otsego County Chamber of Commerce
  const otsegoFetch = await fetch('https://secure2.chambermaster.com/api/associations(2635)/events/details?$orderby=StartTime', {
    headers: {
        'X-ApiKey': '1e07dc03-5438-47c5-829e-1112f6ae9597'
    }
  })
  if (!otsegoFetch.ok) {
    throw new Error('Network response was not ok');
  }
   const otsegoData = await otsegoFetch.json()

  const otsegoFilteredData = await otsegoData.filter(item => item.Status === 2);

  //Cortland County Chamber of Commerce
  const cortlandFetch = await fetch('https://secure2.chambermaster.com/api/associations(2928)/events/details?$orderby=StartTime', {
    headers: {
        'X-ApiKey': '577cd49c-1139-4bee-998e-e2026874536b'
    }
  })
  if (!cortlandFetch.ok) {
    throw new Error('Network response was not ok');
  }
   const cortlandData = await cortlandFetch.json()

  const cortlandFilteredData = await cortlandData.filter(item => item.Status === 2);

  
  //Tompkins County Chamber of Commerce
  const tompkinsFetch = await fetch('https://secure2.chambermaster.com/api/associations(1313)/events/details?$orderby=StartTime', {
    headers: {
        'X-ApiKey': '283282da-dbb7-41c8-9589-e2c5253f3d9f'
    }
  })
  if (!tompkinsFetch.ok) {
    throw new Error('Network response was not ok');
  }
   const tompkinsData = await tompkinsFetch.json()

  const tompkinsFilteredData = await tompkinsData.filter(item => item.Status === 2);

  
  //Tioga County Chamber of Commerce
  const tiogaFetch = await fetch('https://secure2.chambermaster.com/api/associations(2820)/events/details?$orderby=StartTime', {
    headers: {
        'X-ApiKey': '4fddde25-8ec8-49f2-8649-3a78958953b1'
    }
  })
  if (!tiogaFetch.ok) {
    throw new Error('Network response was not ok');
  }
   const tiogaData = await tiogaFetch.json()

  const tiogaFilteredData = await tiogaData.filter(item => item.Status === 2);


  const events = [...otsegoFilteredData, ...cortlandFilteredData, ...tompkinsFilteredData, ...tiogaFilteredData];
  
  return otsegoFilteredData;

})