/**
 * Weather service for handling weather API requests
 */

/**
 * Fetch weather data from server endpoint
 *
 * @param {Object} coords - Coordinates object
 * @param {number} coords.latitude - Latitude
 * @param {number} coords.longitude - Longitude
 * @param {boolean} [force] - Force skip cache
 * @returns {Promise} Weather data
 */
export const fetchWeatherData = (coords, force = false) => {
  console.info("🛰️ [Weather Service] Fetching general weather data...");
  return fetch("/api/weather", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...coords, force }),
  }).then((response) => {
    if (!response.ok) {
      let errorMsg = `Weather API error: ${response.status}`;
      return response.json()
        .then((errorData) => {
          if (errorData.message) {
            errorMsg = errorData.message;
          } else if (errorData.error) {
            errorMsg = errorData.error;
          }
          throw new Error(errorMsg);
        })
        .catch(() => {
          throw new Error(errorMsg);
        });
    }
    return response.json();
  });
};

/**
 * Fetch hourly weather data
 *
 * @param {Object} coords - Coordinates object
 * @param {number} coords.latitude - Latitude
 * @param {number} coords.longitude - Longitude
 * @param {boolean} [force] - Force skip cache
 * @returns {Promise} Hourly weather data
 */
export const fetchHourlyWeatherData = (coords, force = false) => {
  console.info("🛰️ [Weather Service] Fetching hourly weather data...");
  return fetch("/api/weather/hourly", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...coords, force }),
  }).then((response) => {
    if (!response.ok) {
      let errorMsg = `Hourly weather API error: ${response.status}`;
      return response.json()
        .then((errorData) => {
          if (errorData.message) {
            errorMsg = errorData.message;
          } else if (errorData.error) {
            errorMsg = errorData.error;
          }
          throw new Error(errorMsg);
        })
        .catch(() => {
          throw new Error(errorMsg);
        });
    }
    return response.json();
  });
};

/**
 * Fetch daily weather data
 *
 * @param {Object} coords - Coordinates object
 * @param {number} coords.latitude - Latitude
 * @param {number} coords.longitude - Longitude
 * @param {boolean} [force] - Force skip cache
 * @returns {Promise} Daily weather data
 */
export const fetchDailyWeatherData = (coords, force = false) => {
  console.info("🛰️ [Weather Service] Fetching daily weather data...");
  return fetch("/api/weather/daily", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...coords, force }),
  }).then((response) => {
    if (!response.ok) {
      let errorMsg = `Daily weather API error: ${response.status}`;
      return response.json()
        .then((errorData) => {
          if (errorData.message) {
            errorMsg = errorData.message;
          } else if (errorData.error) {
            errorMsg = errorData.error;
          }
          throw new Error(errorMsg);
        })
        .catch(() => {
          throw new Error(errorMsg);
        });
    }
    return response.json();
  });
};

/**
 * Fetch current weather data
 *
 * @param {Object} coords - Coordinates object
 * @param {number} coords.latitude - Latitude
 * @param {number} coords.longitude - Longitude
 * @param {boolean} [force] - Force skip cache
 * @returns {Promise} Current weather data
 */
export const fetchCurrentWeatherData = (coords, force = false) => {
  console.info("🛰️ [Weather Service] Fetching current weather data...");
  return fetch("/api/weather/current", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...coords, force }),
  }).then((response) => {
    if (!response.ok) {
      let errorMsg = `Current weather API error: ${response.status}`;
      return response.json()
        .then((errorData) => {
          if (errorData.message) {
            errorMsg = errorData.message;
          } else if (errorData.error) {
            errorMsg = errorData.error;
          }
          throw new Error(errorMsg);
        })
        .catch(() => {
          throw new Error(errorMsg);
        });
    }
    return response.json();
  });
};

/**
 * Fetch sunrise/sunset data (Proxy via backend)
 *
 * @param {Object} coords - Coordinates object
 * @param {number} coords.latitude - Latitude
 * @param {number} coords.longitude - Longitude
 * @returns {Promise} Sunrise/sunset data
 */
export const fetchSunriseSunsetData = (coords) => {
  const { latitude, longitude } = coords;
  return fetch(
    `/api/weather/sunrise-sunset?latitude=${latitude}&longitude=${longitude}`,
  ).then((response) => {
    if (!response.ok) {
      throw new Error(`Sunrise/Sunset API error: ${response.status}`);
    }
    return response.json();
  });
};
