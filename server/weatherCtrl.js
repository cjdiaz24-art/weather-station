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
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes in milliseconds

// API Call Tracking
let apiCallCounter = {
  total: 0,
  current: 0,
  hourly: 0,
  daily: 0,
  lastReset: new Date().toLocaleDateString(),
};

console.log(`[Usage] API tracker initialized (Limit: 50 requests/day). Restart server to reset counts.`);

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

  console.log(`[Usage] API Call (${type}). Total today: ${apiCallCounter.total}/50`);
  if (apiCallCounter.total >= 45) {
    console.warn(`[Usage] WARNING: Approaching Tomorrow.io free tier limit (45/50 used)`);
  }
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
const getCachedOrFetch = async (key, fetchFn, force = false, type = "unknown") => {
  const now = Date.now();
  
  // 1. Check if we have a valid cached version
  const cached = cache.get(key);
  if (!force && cached && now - cached.timestamp < CACHE_TTL) {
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
      if (['current', 'hourly', 'daily'].includes(type)) {
        trackApiCall(type);
      }
      
      return data;
    })
    .catch((err) => {
      pendingRequests.delete(key);
      throw err;
    });

  pendingRequests.set(key, requestPromise);
  return requestPromise;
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
    const cacheKey = `weather_${latitude}_${longitude}`;

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude are required" });
    }

    if (!CLIMACELL_API_KEY) {
      return res.status(500).json({ error: "Weather API key not configured" });
    }

    const data = await getCachedOrFetch(
      cacheKey,
      async () => {
        const response = await axios.get(
          `${config.tomorrowApiBase}?location=${latitude}%2C${longitude}&fields=temperature%2CprecipitationProbability%2CprecipitationIntensity%2CwindSpeed&timesteps=1h&apikey=${CLIMACELL_API_KEY}`,
        );
        return response.data;
      },
      force,
      "hourly" // This endpoint is used for both general weather and hourly
    );

    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    const errorData = error.response?.data || {
      error: "Failed to fetch weather data",
    };
    errorData.timestamp = timestamp;
    console.error(`[${timestamp}] Weather API error:`, errorData);
    res.status(status).json(errorData);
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
    const cacheKey = `hourly_${latitude}_${longitude}`;

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude are required" });
    }

    if (!CLIMACELL_API_KEY) {
      return res.status(500).json({ error: "Weather API key not configured" });
    }

    const data = await getCachedOrFetch(
      cacheKey,
      async () => {
        const endTime = new Date(
          new Date().getTime() + 60 * 60 * 23 * 1000,
        ).toISOString();

        const response = await axios.get(
          `${config.tomorrowApiBase}?location=${latitude}%2C${longitude}&fields=temperature%2CprecipitationProbability%2CprecipitationIntensity%2CwindSpeed&timesteps=1h&apikey=${CLIMACELL_API_KEY}&endTime=${endTime}`,
        );
        return response.data;
      },
      force,
      "hourly"
    );

    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    const errorData = error.response?.data || {
      error: "Failed to fetch hourly weather data",
    };
    errorData.timestamp = timestamp;
    console.error(`[${timestamp}] Hourly weather API error:`, errorData);
    res.status(status).json(errorData);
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
    const cacheKey = `daily_${latitude}_${longitude}`;

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude are required" });
    }

    if (!CLIMACELL_API_KEY) {
      return res.status(500).json({ error: "Weather API key not configured" });
    }

    const data = await getCachedOrFetch(
      cacheKey,
      async () => {
        const endTime = new Date(
          new Date().getTime() + 4 * 60 * 60 * 24 * 1000,
        ).toISOString();

        const response = await axios.get(
          `${config.tomorrowApiBase}?location=${latitude}%2C${longitude}&fields=temperature%2CprecipitationProbability%2CprecipitationIntensity%2CwindSpeed&timesteps=1d&apikey=${CLIMACELL_API_KEY}&endTime=${endTime}`,
        );
        return response.data;
      },
      force,
      "daily"
    );

    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    const errorData = error.response?.data || {
      error: "Failed to fetch daily weather data",
    };
    errorData.timestamp = timestamp;
    console.error(`[${timestamp}] Daily weather API error:`, errorData);
    res.status(status).json(errorData);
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
    const cacheKey = `current_${latitude}_${longitude}`;

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude are required" });
    }

    if (!CLIMACELL_API_KEY) {
      return res.status(500).json({ error: "Weather API key not configured" });
    }

    const data = await getCachedOrFetch(
      cacheKey,
      async () => {
        const response = await axios.get(
          `${config.tomorrowRealtimeApiBase}?location=${latitude}%2C${longitude}&apikey=${CLIMACELL_API_KEY}`,
        );
        return response.data;
      },
      force,
      "current"
    );

    res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    const timestamp = new Date().toLocaleString();
    const errorData = error.response?.data || {
      error: "Failed to fetch current weather data",
    };
    errorData.timestamp = timestamp;
    console.error(`[${timestamp}] Current weather API error:`, errorData);
    res.status(status).json(errorData);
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
      timestamp: timestamp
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

    const response = await axios.get(
      `${config.locationIqApiBase}?key=${REVERSE_GEO_API_KEY}&lat=${latitude}&lon=${longitude}&format=json`,
    );

    res.json(response.data);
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
};
