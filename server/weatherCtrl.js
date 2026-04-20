/**
 * Weather controller for handling weather API requests
 */

require("dotenv").config();

const axios = require("axios");
const config = require("./config");

// Get API keys from environment variables
const CLIMACELL_API_KEY = process.env.CLIMACELL_API_KEY;
const MAPBOX_API_KEY = process.env.MAP_API_KEY;
const REVERSE_GEO_API_KEY = process.env.REVERSE_GEO_API_KEY;

// Check if API keys are available
if (!CLIMACELL_API_KEY) {
  console.warn(
    "Warning: CLIMACELL_API_KEY not found in environment variables. Please add it to your .env file.",
  );
}

if (!MAPBOX_API_KEY) {
  console.warn(
    "Warning: MAP_API_KEY not found in environment variables. Please add it to your .env file.",
  );
}

if (!REVERSE_GEO_API_KEY) {
  console.warn(
    "Warning: REVERSE_GEO_API_KEY not found in environment variables. Please add it to your .env file.",
  );
}

// Cache store to limit API requests
const cache = new Map();
const pendingRequests = new Map();

// Different TTLs for different data types to optimize caching
const CACHE_TTL = {
  current: 10 * 60 * 1000, // 10 minutes for current weather
  hourly: 30 * 60 * 1000, // 30 minutes for hourly forecast
  daily: 60 * 60 * 1000, // 1 hour for daily forecast
  default: 30 * 60 * 1000, // 30 minutes default
};

// Rate limiting - track requests per minute, hour, and day
const rateLimiter = {
  secondRequests: [],
  minuteRequests: [],
  hourRequests: [],
  dayRequests: [],
  maxPerSecond: 3,
  maxPerMinute: 10,
  maxPerHour: 25,
  maxPerDay: 500,

  // Check if request is allowed based on rate limits
  isAllowed: function () {
    const now = Date.now();

    // Clean old requests
    this.secondRequests = this.secondRequests.filter((time) => now - time < 1000);
    this.minuteRequests = this.minuteRequests.filter((time) => now - time < 60000);
    this.hourRequests = this.hourRequests.filter((time) => now - time < 3600000);
    this.dayRequests = this.dayRequests.filter((time) => now - time < 86400000);

    // Check limits
    if (this.secondRequests.length >= this.maxPerSecond) {
      console.warn(`[Rate Limit] Too many requests this second (${this.secondRequests.length}/${this.maxPerSecond})`);
      return false;
    }

    if (this.minuteRequests.length >= this.maxPerMinute) {
      console.warn(`[Rate Limit] Too many requests this minute (${this.minuteRequests.length}/${this.maxPerMinute})`);
      return false;
    }

    if (this.hourRequests.length >= this.maxPerHour) {
      console.warn(`[Rate Limit] Too many requests this hour (${this.hourRequests.length}/${this.maxPerHour})`);
      return false;
    }

    // Add current request
    this.secondRequests.push(now);
    this.minuteRequests.push(now);
    this.hourRequests.push(now);
    this.dayRequests.push(now);

    return true;
  },
};

// API Call Tracking
let apiCallCounter = {
  total: 0,
  current: 0,
  hourly: 0,
  daily: 0,
  lastReset: new Date().toLocaleDateString(),
};

console.log(
  `[Usage] API tracker initialized (Limit: 500 requests/day). Restart server to reset counts.`,
);

/**
 * Increment and log API call usage
 * @param {String} type One of 'current', 'hourly', 'daily'
 */
const trackApiCall = (type) => {
  const today = new Date().toLocaleDateString();

  // Reset daily counter if it's a new day
  if (apiCallCounter.lastReset !== today) {
    console.log(`[Usage] New day detected (${today}). Resetting API counter.`);
    apiCallCounter = {
      total: 0,
      current: 0,
      hourly: 0,
      daily: 0,
      lastReset: today,
    };
  }

  apiCallCounter.total++;
  apiCallCounter[type]++;

  console.log(
    `[Usage] API Call (${type}). Total today: ${apiCallCounter.total}/500`,
  );
  if (apiCallCounter.total >= 450) {
    console.warn(
      `[Usage] WARNING: Approaching Tomorrow.io free tier limit (450/500 used)`,
    );
  }
};

/**
 * Maps WMO weather codes (Open-Meteo) to Tomorrow.io codes
 * @param {Number} code WMO weather code
 * @returns {Number} Tomorrow.io weather code
 */
const wmoToTomorrowCode = (code) => {
  const mapping = {
    0: 1000, // Clear sky
    1: 1100, // Mainly clear
    2: 1101, // Partly cloudy
    3: 1001, // Cloudy
    45: 2000, // Fog
    48: 2000, // Fog
    51: 4000, // Drizzle
    53: 4000, // Drizzle
    55: 4000, // Drizzle
    56: 6000, // Freezing Drizzle
    57: 6000, // Freezing Drizzle
    61: 4200, // Light Rain
    63: 4001, // Rain
    65: 4201, // Heavy Rain
    66: 6001, // Freezing Rain
    67: 6001, // Freezing Rain
    71: 5100, // Light Snow
    73: 5000, // Snow
    75: 5101, // Heavy Snow
    77: 7000, // Snow grains
    80: 4001, // Rain showers
    81: 4001, // Rain showers
    82: 4201, // Rain showers
    85: 5000, // Snow showers
    86: 5000, // Snow showers
    95: 8000, // Thunderstorm
    96: 8000, // Thunderstorm
    99: 8000, // Thunderstorm
  };
  return mapping[code] || 1000;
};

/**
 * Infers Tomorrow.io precipitation type from WMO code
 * @param {Number} code WMO weather code
 * @returns {Number} Precipitation type (0: None, 1: Rain, 2: Snow, 3: Sleet, 4: Freezing Rain)
 */
const getPrecipitationType = (code) => {
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 1; // Rain
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 2; // Snow
  if ([56, 57, 66, 67].includes(code)) return 4; // Freezing Rain
  return 0;
};

/**
 * Get data from cache or fetch from API
 *
 * @param {String} key Cache key
 * @param {Function} fetchFn Function to fetch fresh data
 * @param {Boolean} force Force skip cache
 * @param {String} type Request type for tracking
 * @returns {Promise<Object>} Data
 */
const getCachedOrFetch = async (
  key,
  fetchFn,
  force = false,
  type = "unknown",
) => {
  const now = Date.now();

  // Check rate limiting first
  if (!rateLimiter.isAllowed()) {
    console.warn(
      `[Rate Limit] Request blocked due to rate limiting for ${key}`,
    );
    throw new Error("Too many requests. Please wait before making more calls.");
  }

  // 1. Check if we have a valid cached version
  const cached = cache.get(key);
  const ttl = CACHE_TTL[type] || CACHE_TTL.default;
  if (!force && cached && now - cached.timestamp < ttl) {
    console.log(`[Cache] Serving ${key} from cache`);
    return cached.data;
  }

  // 2. Check if a request for this key is already in flight
  if (pendingRequests.has(key)) {
    console.log(`[Cache] Request for ${key} already in flight, waiting...`);
    return pendingRequests.get(key);
  }

  // 3. Start a new request and track it
  console.log(`[Cache] Fetching fresh data for ${key}`);
  const requestPromise = fetchFn()
    .then((data) => {
      cache.set(key, { data, timestamp: Date.now() });
      pendingRequests.delete(key);

      // Track successful call
      if (["current", "hourly", "daily"].includes(type)) {
        trackApiCall(type);
      }

      return data;
    })
    .catch((err) => {
      pendingRequests.delete(key);
      // Handle rate limit error specifically
      if (err.response?.status === 429) {
        console.error(
          `[API Error] Rate limit exceeded for ${key}. Error:`,
          err.response.data,
        );
        // Remove the key from cache to allow retry
        cache.delete(key);
      }
      throw err;
    });

  pendingRequests.set(key, requestPromise);
  return requestPromise;
};

/**
 * Shared function to fetch all forecast data from Tomorrow.io
 *
 * @param {Number} latitude
 * @param {Number} longitude
 * @param {Boolean} force
 * @returns {Promise<Object>} Forecast data
 */
const getForecastData = async (latitude, longitude, force = false) => {
  const cacheKey = `forecast_om_${latitude}_${longitude}`;

  return getCachedOrFetch(
    cacheKey,
    async () => {
      const url = `${config.openMeteoApiBase}?latitude=${latitude}&longitude=${longitude}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,cloud_cover&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code&wind_speed_unit=ms&precipitation_unit=mm&timezone=auto`;
      
      console.log(`[Open-Meteo] Fetching data from: ${url}`);
      const response = await axios.get(url);
      const omData = response.data;

      // Localize time strings (API returns them in local timezone of location)
      const normalized = {
        timezone: omData.timezone,
        timezone_offset: omData.utc_offset_seconds,
        timelines: {
          hourly: omData.hourly.time.map((time, i) => ({
            time: time, // Keep as local time string
            values: {
              temperature: omData.hourly.temperature_2m[i],
              humidity: omData.hourly.relative_humidity_2m[i],
              precipitationProbability: omData.hourly.precipitation_probability[i],
              precipitationIntensity: omData.hourly.precipitation[i],
              weatherCode: wmoToTomorrowCode(omData.hourly.weather_code[i]),
              windSpeed: omData.hourly.wind_speed_10m[i],
              cloudCover: omData.hourly.cloud_cover[i],
              precipitationType: getPrecipitationType(omData.hourly.weather_code[i])
            }
          })),
          daily: omData.daily.time.map((time, i) => ({
            time: time + 'T12:00:00', // Local mid-day
            values: {
              temperatureMax: omData.daily.temperature_2m_max[i],
              temperatureMin: omData.daily.temperature_2m_min[i],
              precipitationProbability: omData.daily.precipitation_probability_max[i],
              precipitationIntensity: omData.daily.precipitation_sum[i],
              weatherCode: wmoToTomorrowCode(omData.daily.weather_code[i]),
              windSpeed: omData.daily.wind_speed_10m_max[i]
            }
          }))
        }
      };

      console.log(`\n========================================`);
      console.log(`📡 [WEATHER UPDATE] ${new Date().toLocaleString()}`);
      console.log(`📍 Location: ${latitude}, ${longitude}`);
      console.log(`🌍 Timezone: ${omData.timezone} (UTC${omData.utc_offset_seconds >= 0 ? '+' : ''}${omData.utc_offset_seconds / 3600}h)`);
      console.log(`🌡️  Current Temp: ${normalized.timelines.hourly[0]?.values.temperature}°C`);
      console.log(`🕒 Forecast Start: ${normalized.timelines.hourly[0]?.time}`);
      console.log(`📅 Daily Forecast (First): ${normalized.timelines.daily[0]?.time}`);
      console.log(`========================================\n`);

      return normalized;
    },
    force,
    "current",
  );
};

/**
 * Fetch weather data from Tomorrow.io API
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchWeatherData = async (req, res) => {
  try {
    const { latitude, longitude, force } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required" });
    }
    const data = await getForecastData(latitude, longitude, force);
    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] Weather API error:`, error.message);
    res.status(status).json({ error: "Failed to fetch weather data", timestamp });
  }
};

/**
 * Fetch hourly weather data from Tomorrow.io API
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchHourlyWeatherData = async (req, res) => {
  try {
    const { latitude, longitude, force } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required" });
    }
    const data = await getForecastData(latitude, longitude, force);
    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] Hourly weather API error:`, error.message);
    res.status(status).json({ error: "Failed to fetch hourly weather data", timestamp });
  }
};

/**
 * Fetch daily weather data from Tomorrow.io API
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchDailyWeatherData = async (req, res) => {
  try {
    const { latitude, longitude, force } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required" });
    }
    const data = await getForecastData(latitude, longitude, force);
    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] Daily weather API error:`, error.message);
    res.status(status).json({ error: "Failed to fetch daily weather data", timestamp });
  }
};

/**
 * Fetch current weather data from Tomorrow.io API
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchCurrentWeatherData = async (req, res) => {
  try {
    const { latitude, longitude, force } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required" });
    }
    const data = await getForecastData(latitude, longitude, force);
    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] Current weather API error:`, error.message);
    res.status(status).json({ error: "Failed to fetch current weather data", timestamp });
  }
};

/**
 * Fetch all weather data in a single request (Consolidated)
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchAllWeatherData = async (req, res) => {
  try {
    const { latitude, longitude, force } = req.body;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required" });
    }
    const data = await getForecastData(latitude, longitude, force);
    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] Consolidated Weather API error:`, error.message);
    res.status(status).json({ error: "Failed to fetch consolidated weather data", timestamp });
  }
};

/**
 * Fetch sunrise/sunset data (Proxy)
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchSunriseSunset = async (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude are required" });
    }

    const response = await axios.get(
      `${config.sunriseSunsetApiBase}?lat=${latitude}&lng=${longitude}&formatted=0`,
    );

    res.json(response.data);
  } catch (error) {
    const timestamp = new Date().toLocaleString();
    console.error(`[${timestamp}] Sunrise/Sunset API error:`, error.message);
    res.status(500).json({
      error: "Failed to fetch sunrise/sunset data",
      timestamp: timestamp,
    });
  }
};

/**
 * Fetch reverse geocode data from LocationIQ (Proxy)
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchReverseGeocode = async (req, res) => {
  try {
    const latitude = req.query.latitude || req.query.lat;
    const longitude = req.query.longitude || req.query.lon;
    const cacheKey = `geocode_${latitude}_${longitude}`;

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude are required" });
    }

    if (!REVERSE_GEO_API_KEY) {
      return res
        .status(500)
        .json({ error: "Reverse Geocode API key not configured" });
    }

    const data = await getCachedOrFetch(
      cacheKey,
      async () => {
        const response = await axios.get(
          `${config.locationIqApiBase}?key=${REVERSE_GEO_API_KEY}&lat=${latitude}&lon=${longitude}&format=json`,
        );
        return response.data;
      },
      false, // We don't usually need to force refresh geocoding
      "geocode",
    );

    res.json(data);
  } catch (error) {
    const timestamp = new Date().toLocaleString();
    const status = error.response?.status || 500;
    const errorData = error.response?.data || {
      error: "Failed to fetch reverse geocode data",
    };
    errorData.timestamp = timestamp;
    console.error(`[${timestamp}] Reverse Geocode API error:`, errorData);
    res.status(status).json(errorData);
  }
};

/**
 * Fetch radar timestamps from RainViewer (Proxy)
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const fetchRadarTimestamps = async (req, res) => {
  try {
    const response = await axios.get(config.rainViewerMapsUrl);
    const data = response.data;

    // Log latest radar path to terminal for debugging
    /*
    if (data && data.host && data.radar && data.radar.past && data.radar.past.length > 0) {
      const latest = data.radar.past[data.radar.past.length - 1];
      console.log(`[Radar Debug] Latest RainViewer Base URL: ${data.host}${latest.path}`);
      console.log(`[Radar Debug] Seattle Example Tile: ${data.host}${latest.path}/512/7/20/44/6/1_1.png`);
    }
    */

    res.json(data);
  } catch (error) {
    console.error("Radar timestamps API error:", error.message);
    res.status(500).json({ error: "Failed to fetch radar timestamps" });
  }
};

module.exports = {
  fetchWeatherData,
  fetchHourlyWeatherData,
  fetchDailyWeatherData,
  fetchCurrentWeatherData,
  fetchSunriseSunset,
  fetchReverseGeocode,
  fetchRadarTimestamps,
  fetchAllWeatherData,
};
