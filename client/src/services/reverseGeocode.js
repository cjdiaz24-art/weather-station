let prevCoords = {};
let prevResult = null;

/**
 * Reverse geocode lookup
 *
 * @param {Object} params
 * @param {Number} params.lat latitude
 * @param {Number} params.lon longitude
 * @returns {Promise} API result
 */
function reverseGeocode({ lat, lon }) {  
  return new Promise((resolve, reject) => {
    if (prevCoords.lat === lat && prevCoords.lon === lon) {
      return resolve(prevResult);
    }
    
    fetch(`/api/weather/reverse-geocode?lat=${lat}&lon=${lon}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Reverse geocode failed: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {        
        prevCoords = { lat, lon };
        prevResult = data;
        resolve(data);
      })
      .catch((err) => {
        reject(err);
      });

    // return reject(); //tempoarily disabling
    // axios
    //   .get(
    //     `https://api.bigdatacloud.net/data/reverse-geocode?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    //   )
    //   .then((res) => {
    //     prevCoords = { lat, lon };
    //     prevResult = res.data;
    //     resolve(res.data);
    //   })
    //   .catch((err) => {
    //     reject(err);
    //   });
  });
}

export default reverseGeocode;
