import React, { createContext, useState, useCallback, useMemo } from "react";
import { getSettings } from "~/settings";
import PropTypes from "prop-types";
import { getCoordsFromApi } from "~/services/geolocation";

import {
  fetchHourlyWeatherData,
  fetchDailyWeatherData,
  fetchCurrentWeatherData,
  fetchSunriseSunsetData,
  fetchAllWeatherData
} from "~/services/weatherService";

export const AppContext = createContext();

const TEMP_UNIT_STORAGE_KEY = "tempUnit";
const SPEED_UNIT_STORAGE_KEY = "speedUnit";
const LENGTH_UNIT_STORAGE_KEY = "lengthUnit";
const CLOCK_UNIT_STORAGE_KEY = "clockTime";
const UNIT_SYSTEM_STORAGE_KEY = "unitSystem";
const TIME_PREFERENCE_STORAGE_KEY = "timePreference";
const MOUSE_HIDE_STORAGE_KEY = "mouseHide";

/**
 * App context provider
 *
 * @param {Object} props
 * @param {Node} props.children
 * @returns {JSX.Element} Context provider
 */
export function AppContextProvider({ children }) {
  const [mapApiKey, setMapApiKey] = useState(null);
  const [weatherApiKey, setWeatherApiKey] = useState(null);
  const [reverseGeoApiKey, setReverseGeoApiKey] = useState(null);
  const [browserGeo, setBrowserGeo] = useState(null);
  const [mapGeo, setMapGeo] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const [currentWeatherData, setCurrentWeatherData] = useState(null);
  const [currentWeatherDataErr, setCurrentWeatherDataErr] = useState(null);
  const [currentWeatherDataErrMsg, setCurrentWeatherDataErrMsg] = useState(
    null
  );
  const [hourlyWeatherData, setHourlyWeatherData] = useState(null);
  const [hourlyWeatherDataErr, setHourlyWeatherDataErr] = useState(null);
  const [hourlyWeatherDataErrMsg, setHourlyWeatherDataErrMsg] = useState(null);
  const [dailyWeatherData, setDailyWeatherData] = useState(null);
  const [dailyWeatherDataErr, setDailyWeatherDataErr] = useState(null);
  const [dailyWeatherDataErrMsg, setDailyWeatherDataErrMsg] = useState(null);
  const [panToCoords, setPanToCoords] = useState(null);
  const [markerIsVisible, setMarkerIsVisible] = useState(true);
  const [tempUnit, setTempUnit] = useState("f"); // fahrenheit or celsius
  const [speedUnit, setSpeedUnit] = useState("mph"); // mph or ms for m/s
  const [lengthUnit, setLengthUnit] = useState("in"); // in or mm
  const [clockTime, setClockTime] = useState("12"); // 12h or 24h time for clock
  const [animateWeatherMap, setAnimateWeatherMap] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [customLat, setCustomLat] = useState(null);
  const [customLon, setCustomLon] = useState(null);
  const [mouseHide, setMouseHide] = useState(false);
  const [sunriseTime, setSunriseTime] = useState(null);
  const [sunsetTime, setSunsetTime] = useState(null);
  const [unitSystem, setUnitSystem] = useState("imperial"); // 'imperial' or 'metric'
  const [timePreference, setTimePreference] = useState("local"); // 'local' or 'device'
  const [locationOffset, setLocationOffset] = useState(0); // UTC offset in seconds
  const [showCloudLayer, setShowCloudLayer] = useState(true);
  const [showRadarLayer, setShowRadarLayer] = useState(true);

  /**
   * Save mouse hide state
   *
   * @param {Boolean} newVal
   */
  const saveMouseHide = useCallback((newVal) => {
    let newState;
    try {
      newState = JSON.parse(newVal);
    } catch (e) {
      console.log("saveMouseHide", e);
      return;
    }
    setMouseHide(newState);
    window.localStorage.setItem(MOUSE_HIDE_STORAGE_KEY, newState);
  }, []);

  /**
   * Save clock time
   *
   * @param {String} newVal `12` or `24`
   */
  const saveClockTime = useCallback((newVal) => {
    setClockTime(newVal);
    window.localStorage.setItem(CLOCK_UNIT_STORAGE_KEY, newVal);
  }, []);


  const saveTimePreference = useCallback((newVal) => {
    setTimePreference(newVal);
    window.localStorage.setItem(TIME_PREFERENCE_STORAGE_KEY, newVal);
  }, []);

  const saveTempUnit = useCallback((newVal) => {
    setTempUnit(newVal);
    window.localStorage.setItem(TEMP_UNIT_STORAGE_KEY, newVal);
  }, []);

  const saveSpeedUnit = useCallback((newVal) => {
    setSpeedUnit(newVal);
    window.localStorage.setItem(SPEED_UNIT_STORAGE_KEY, newVal);
  }, []);

  const saveLengthUnit = useCallback((newVal) => {
    setLengthUnit(newVal);
    window.localStorage.setItem(LENGTH_UNIT_STORAGE_KEY, newVal);
  }, []);

  const saveUnitSystem = useCallback((newVal) => {
    setUnitSystem(newVal);
    window.localStorage.setItem(UNIT_SYSTEM_STORAGE_KEY, newVal);
    
    // Also sync individual units
    if (newVal === "imperial") {
      saveTempUnit("f");
      saveSpeedUnit("mph");
      saveLengthUnit("in");
    } else {
      saveTempUnit("c");
      saveSpeedUnit("ms");
      saveLengthUnit("mm");
    }
  }, [saveTempUnit, saveSpeedUnit, saveLengthUnit]);

  const loadStoredData = useCallback(() => {
    const temp = window.localStorage.getItem(TEMP_UNIT_STORAGE_KEY);
    const speed = window.localStorage.getItem(SPEED_UNIT_STORAGE_KEY);
    const length = window.localStorage.getItem(LENGTH_UNIT_STORAGE_KEY);
    const clock = window.localStorage.getItem(CLOCK_UNIT_STORAGE_KEY);
    const timePref = window.localStorage.getItem(TIME_PREFERENCE_STORAGE_KEY);

    let mouseHideState;
    try {
      mouseHideState = JSON.parse(
        window.localStorage.getItem(MOUSE_HIDE_STORAGE_KEY)
      );
    } catch (e) {
      console.log("mouseHide", e);
    }

    setMouseHide(!!mouseHideState);
    if (temp) setTempUnit(temp);
    if (speed) setSpeedUnit(speed);
    if (length) setLengthUnit(length);
    if (clock) setClockTime(clock);
    if (timePref) setTimePreference(timePref);
    
    const unitSys = window.localStorage.getItem(UNIT_SYSTEM_STORAGE_KEY);
    if (unitSys) setUnitSystem(unitSys);
  }, []);

  /**
   * Set custom starting lat/lon
   *
   * @returns {Promise} lat/lon
   * @private
   */
  const getCustomLatLon = useCallback(() => {
    return new Promise((resolve, reject) => {
      getSettings()
        .then((res) => {
          if (res) {
            const { startingLat, startingLon } = res;
            if (startingLat) {
              setCustomLat(startingLat);
            }
            if (startingLon) {
              setCustomLon(startingLon);
            }
          }
          resolve(res);
        })
        .catch((err) => {
          console.log("could not read settings.json", err);
          reject(err);
        });
    });
  }, []);

  /**
   * Set the map to a given position
   *
   * @param {Object} coords coordinates
   * @param {String} coords.latitude
   * @param {String} coords.longitude
   */
  const setMapPosition = useCallback((coords) => {
    if (!coords) return;

    // Prevent redundant updates if coordinates are the same
    if (mapGeo && 
        mapGeo.latitude !== undefined && mapGeo.longitude !== undefined &&
        Number(coords.latitude).toFixed(4) === Number(mapGeo.latitude).toFixed(4) && 
        Number(coords.longitude).toFixed(4) === Number(mapGeo.longitude).toFixed(4)) {
      console.log("🛰️ [Client] Location unchanged, skipping fetch.");
      return;
    }

    console.log("🛰️ [Client] Location changed, updating weather data:", coords);
    updateAllWeatherData(coords);
    setMapGeo(coords);
    setPanToCoords(coords);
  }, [mapGeo, updateAllWeatherData]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetMapPosition = useCallback(() => {
    if (browserGeo) {
      setMapPosition(browserGeo);
    }
  }, [browserGeo, setMapPosition]);

  /**
   * Gets geolocation and sets it, unless custom starting coordinates are provided.
   *
   * @returns {Object} coords
   */
  const getBrowserGeo = useCallback(() => {
    return new Promise((resolve, reject) => {
      getCustomLatLon()
        .then((res) => {
          const startingLat = res?.startingLat;
          const startingLon = res?.startingLon;

          if (startingLat && startingLon) {
            const latLon = {
              latitude: parseFloat(startingLat),
              longitude: parseFloat(startingLon),
            };
            setBrowserGeo(latLon);
            if (!mapGeo ||
              latLon.latitude !== mapGeo.latitude ||
              latLon.longitude !== mapGeo.longitude) {
              setMapGeo(latLon); //Set initial map coords to custom lat/lon
            }
            resolve(latLon);
          } else {
            getCoordsFromApi()
              .then((res) => {
                if (!res) {
                  return reject("Could not get browser geolocation data");
                }
                const { latitude, longitude } = res;
                const latLon = { latitude, longitude };
                setBrowserGeo(latLon);
                console.log("🛰️ [Client] Browser geolocation found:", latLon);
                setMapPosition(latLon); // Use setMapPosition to trigger weather fetch and handle equality
                resolve(res);
              })
              .catch((err) => {
                reject(err);
              });
          }
        })
        .catch((err) => {
          console.log("err!", err);
        });
    });
  }, [getCustomLatLon, mapGeo]);

  /**
   * Retrieves map API key and sets it
   *
   * @returns {Promise} Weather API Key
   */
  const getMapApiKey = useCallback(() => {
    return new Promise((resolve, reject) => {
      getSettings()
        .then((res) => {
          if (!res || (res && !res.mapApiKey)) {
            setSettingsMenuOpen(true);
            return reject("Map API key missing!");
          }
          setMapApiKey(res && res.mapApiKey ? res.mapApiKey : null);
          resolve();
        })
        .catch((err) => {
          reject(err);
        });
    });
  }, []);

  const getWeatherApiKey = useCallback(() => {
    return new Promise((resolve, reject) => {
      getSettings()
        .then((res) => {
          if (!res || (res && !res.weatherApiKey)) {
            return reject("Weather API key missing!");
          }
          setWeatherApiKey(res && res.weatherApiKey ? res.weatherApiKey : null);
          resolve();
        })
        .catch((err) => {
          reject(err);
        });
    });
  }, []);

  const getReverseGeoApiKey = useCallback(() => {
    return new Promise((resolve, reject) => {
      getSettings()
        .then((res) => {
          if (!res || (res && !res.reverseGeoApiKey)) {
            return reject("Reverse geolocation API key missing!");
          }
          setReverseGeoApiKey(
            res && res.reverseGeoApiKey ? res.reverseGeoApiKey : null
          );
          resolve();
        })
        .catch((err) => {
          reject(err);
        });
    });
  }, []);

  const updateCurrentWeatherData = useCallback((coords, force = false, retryCount = 0) => {
    setCurrentWeatherDataErr(null);
    setCurrentWeatherDataErrMsg(null);

    return new Promise((resolve, reject) => {
      if (!coords) {
        setCurrentWeatherDataErr(true);
        return reject("No coords");
      }

      fetchCurrentWeatherData(coords, force)
        .then((res) => {
          if (!res || !res.timelines) {
            return reject({ message: "Invalid response format" });
          }
          const { timelines } = res;
          const data = {
            data: {
              values: timelines.hourly[0].values
            }
          };
          setCurrentWeatherData(data);
          resolve(data);
        })
        .catch((err) => {
          // If we hit a rate limit error and haven't retried yet, retry after a delay
          if (err.message && err.message.includes('429') && retryCount < 2) {
            console.warn(`[Weather] Rate limit hit, retrying in 5 seconds (attempt ${retryCount + 1})`);
            setTimeout(() => {
              updateCurrentWeatherData(coords, force, retryCount + 1)
                .then(resolve)
                .catch(reject);
            }, 5000);
            return;
          }

          setCurrentWeatherDataErr(true);
          if (err && err.message) {
            setCurrentWeatherDataErrMsg(err.message);
          }
          reject(err);
        });
    });
  }, []);

  const updateHourlyWeatherData = useCallback((coords, force = false, retryCount = 0) => {
    setHourlyWeatherDataErr(null);
    setHourlyWeatherDataErrMsg(null);

    return new Promise((resolve, reject) => {
      if (!coords) {
        setHourlyWeatherDataErr(true);
        return reject("No coords");
      }

      fetchHourlyWeatherData(coords, force)
        .then((res) => {
          if (!res || !res.timelines) {
            return reject("Invalid response format");
          }
          const { timelines } = res;
          const data = {
            data: {
              timelines: [
                {
                  intervals: timelines.hourly.map(h => ({
                    startTime: h.time,
                    values: h.values
                  }))
                }
              ]
            }
          };
          setHourlyWeatherData(data);
          resolve(data);
        })
        .catch((err) => {
          // If we hit a rate limit error and haven't retried yet, retry after a delay
          if (err.message && err.message.includes('429') && retryCount < 2) {
            console.warn(`[Weather] Rate limit hit, retrying in 5 seconds (attempt ${retryCount + 1})`);
            setTimeout(() => {
              updateHourlyWeatherData(coords, force, retryCount + 1)
                .then(resolve)
                .catch(reject);
            }, 5000);
            return;
          }

          setHourlyWeatherDataErr(true);
          if (err && err.message) {
            setHourlyWeatherDataErrMsg(err.message);
          }
          reject(err);
        });
    });
  }, []);

  const updateDailyWeatherData = useCallback((coords, force = false, retryCount = 0) => {
    setDailyWeatherDataErr(null);
    setDailyWeatherDataErrMsg(null);

    return new Promise((resolve, reject) => {
      if (!coords) {
        setDailyWeatherDataErr(true);
        return reject("No coords");
      }

      fetchDailyWeatherData(coords, force)
        .then((res) => {
          if (!res || !res.timelines) {
            return reject("Invalid response format");
          }
          const { timelines } = res;
          const data = {
            data: {
              timelines: [
                {
                  intervals: timelines.daily.map(d => ({
                    startTime: d.time,
                    values: d.values
                  }))
                }
              ]
            }
          };
          setDailyWeatherData(data);
          resolve(data);
        })
        .catch((err) => {
          // If we hit a rate limit error and haven't retried yet, retry after a delay
          if (err.message && err.message.includes('429') && retryCount < 2) {
            console.warn(`[Weather] Rate limit hit, retrying in 5 seconds (attempt ${retryCount + 1})`);
            setTimeout(() => {
              updateDailyWeatherData(coords, force, retryCount + 1)
                .then(resolve)
                .catch(reject);
            }, 5000);
            return;
          }

          setDailyWeatherDataErr(true);
          if (err && err.message) {
            setDailyWeatherDataErrMsg(err.message);
          }
          reject(err);
        });
    });
  }, []);

  const updateAllWeatherData = useCallback((coords, force = false) => {
    setCurrentWeatherDataErr(null);
    setCurrentWeatherDataErrMsg(null);
    setHourlyWeatherDataErr(null);
    setHourlyWeatherDataErrMsg(null);
    setDailyWeatherDataErr(null);
    setDailyWeatherDataErrMsg(null);

    return new Promise((resolve, reject) => {
      if (!coords) {
        setCurrentWeatherDataErr(true);
        setHourlyWeatherDataErr(true);
        setDailyWeatherDataErr(true);
        return reject("No coords");
      }

      fetchAllWeatherData(coords, force)
        .then((res) => {
          console.group("🛰️ [Client] Weather Data Update");
          console.log("Response Data:", res);
          
          // Expose to window for easy debugging in browser console
          const responseData = res.data || res;
          window.debugWeatherData = responseData;

          if (!responseData || !responseData.timelines) {
            console.error("Invalid response format: missing timelines");
            console.groupEnd();
            return reject("Invalid response format");
          }

          const { timelines } = responseData;

          // Extra safety: Check if we actually have data nodes
          if (!timelines.hourly || timelines.hourly.length === 0) {
            console.groupEnd();
            return reject("No hourly data returned");
          }

          // 1. Map to Current Weather State
          if (timelines.hourly && timelines.hourly.length > 0) {
            setCurrentWeatherData({
              data: {
                values: timelines.hourly[0].values
              }
            });
          }

          // 2. Map to Hourly Weather State (Normalize to legacy structure for charts)
          if (timelines.hourly) {
            setHourlyWeatherData({
              data: {
                timelines: [
                  {
                    intervals: timelines.hourly.map(h => ({
                      startTime: h.time,
                      values: h.values
                    }))
                  }
                ]
              }
            });
          }

          // 3. Map to Daily Weather State (Normalize to legacy structure for charts)
          if (timelines.daily) {
            setDailyWeatherData({
              data: {
                timelines: [
                  {
                    intervals: timelines.daily.map(d => ({
                      startTime: d.time,
                      values: d.values
                    }))
                  }
                ]
              }
            });
          }

          // Update location offset if present in response
          if (responseData.timezone_offset !== undefined) {
             console.log("🛰️ [Client] Setting location offset:", responseData.timezone_offset);
             setLocationOffset(responseData.timezone_offset);
          } else {
             console.warn("🛰️ [Client] No timezone_offset in response!");
          }

          console.groupEnd();
          resolve(res);
        })
        .catch((err) => {
          console.error("🛰️ [Client] Update Error:", err);
          const errMsg = err?.message || "Failed to fetch weather data";
          setCurrentWeatherDataErr(true);
          setCurrentWeatherDataErrMsg(errMsg);
          setHourlyWeatherDataErr(true);
          setHourlyWeatherDataErrMsg(errMsg);
          setDailyWeatherDataErr(true);
          setDailyWeatherDataErrMsg(errMsg);
          reject(err);
        });
    });
  }, []);


  const updateSunriseSunset = useCallback((coords) => {
    return new Promise((resolve, reject) => {
      if (!coords) {
        setSunriseTime(null);
        setSunsetTime(null);
        return reject("No coords");
      }

      fetchSunriseSunsetData(coords)
        .then((data) => {
          const { results } = data;
          if (results) {
            const { sunrise, sunset } = results;
            setSunriseTime(sunrise);
            setSunsetTime(sunset);
          } else {
            setSunriseTime(null);
            setSunsetTime(null);
          }
          resolve(results);
        })
        .catch((err) => {
          setSunriseTime(null);
          setSunsetTime(null);
          reject(err);
        });
    });
  }, []);
  const refreshAllData = useCallback(() => {
    if (mapGeo) {
      updateAllWeatherData(mapGeo, true);
      updateSunriseSunset(mapGeo);
    }
  }, [mapGeo, updateAllWeatherData, updateSunriseSunset]);

  const toggleMarker = useCallback(() => {
    setMarkerIsVisible(prev => !prev);
  }, []);

  const toggleAnimateWeatherMap = useCallback(() => {
    setAnimateWeatherMap(prev => !prev);
  }, []);

  const toggleSettingsMenuOpen = useCallback(() => {
    setSettingsMenuOpen(prev => !prev);
  }, []);

  const toggleCloudLayer = useCallback(() => {
    setShowCloudLayer(prev => !prev);
  }, []);

  const toggleRadarLayer = useCallback(() => {
    setShowRadarLayer(prev => !prev);
  }, []);

  /**
   * Saves settings to `settings.json`
   *
   * @param {Object} settings
   * @param {String} [settings.mapsKey]
   * @param {String} [settings.weatherKey]
   * @param {String} [settings.geoKey]
   * @param {String} [settings.lat]
   * @param {String} [settings.lon]
   * @returns {Promise} Resolves when complete
   */
  const saveSettingsToJson = useCallback(({ mapsKey, weatherKey, geoKey, lat, lon }) => {
    return new Promise((resolve, reject) => {
      fetch("/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          weatherApiKey: weatherKey,
          mapApiKey: mapsKey,
          reverseGeoApiKey: geoKey,
          startingLat: lat,
          startingLon: lon,
        }),
      })
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Settings update failed: ${res.status}`);
          }
          return res.json();
        })
        .then((data) => {
          resolve(data);
          setMapApiKey(mapsKey);
          setWeatherApiKey(weatherKey);
          setReverseGeoApiKey(geoKey);
          setCustomLat(lat);
          setCustomLon(lon);
        })
        .catch((err) => {
          reject(err);
        });
    });
  }, []);

  const defaultContext = useMemo(() => ({
    reverseGeoApiKey,
    getReverseGeoApiKey,
    weatherApiKey,
    getWeatherApiKey,
    mapApiKey,
    getMapApiKey,
    browserGeo,
    getBrowserGeo,
    darkMode,
    setDarkMode,
    mapGeo,
    setMapGeo,
    setMapPosition,
    resetMapPosition,
    panToCoords,
    setPanToCoords,
    markerIsVisible,
    toggleMarker,
    tempUnit,
    saveTempUnit,
    speedUnit,
    saveSpeedUnit,
    lengthUnit,
    saveLengthUnit,
    animateWeatherMap,
    toggleAnimateWeatherMap,
    settingsMenuOpen,
    setSettingsMenuOpen,
    toggleSettingsMenuOpen,
    getCustomLatLon,
    customLat,
    customLon,
    loadStoredData,
    updateAllWeatherData,
    clockTime,
    saveClockTime,
    saveSettingsToJson,
    updateCurrentWeatherData,
    updateDailyWeatherData,
    updateHourlyWeatherData,
    currentWeatherData,
    currentWeatherDataErr,
    currentWeatherDataErrMsg,
    hourlyWeatherData,
    hourlyWeatherDataErr,
    hourlyWeatherDataErrMsg,
    dailyWeatherData,
    dailyWeatherDataErr,
    dailyWeatherDataErrMsg,
    mouseHide,
    saveMouseHide,
    updateSunriseSunset,
    sunriseTime,
    sunsetTime,
    unitSystem,
    saveUnitSystem,
    timePreference,
    saveTimePreference,
    locationOffset,
    showCloudLayer,
    toggleCloudLayer,
    showRadarLayer,
    toggleRadarLayer,
    refreshAllData,
  }), [
    reverseGeoApiKey, getReverseGeoApiKey, weatherApiKey, getWeatherApiKey,
    mapApiKey, getMapApiKey, browserGeo, getBrowserGeo, darkMode, setDarkMode,
    mapGeo, setMapGeo, setMapPosition, resetMapPosition, panToCoords,
    setPanToCoords, markerIsVisible, toggleMarker, tempUnit, saveTempUnit,
    speedUnit, saveSpeedUnit, lengthUnit, saveLengthUnit, animateWeatherMap,
    toggleAnimateWeatherMap, settingsMenuOpen, setSettingsMenuOpen,
    toggleSettingsMenuOpen, getCustomLatLon, customLat, customLon,
    loadStoredData, updateAllWeatherData, clockTime, saveClockTime, unitSystem, saveUnitSystem,
    timePreference, saveTimePreference, locationOffset, saveSettingsToJson,
    updateCurrentWeatherData, updateDailyWeatherData, updateHourlyWeatherData,
    currentWeatherData, currentWeatherDataErr, currentWeatherDataErrMsg,
    hourlyWeatherData, hourlyWeatherDataErr, hourlyWeatherDataErrMsg,
    dailyWeatherData, dailyWeatherDataErr, dailyWeatherDataErrMsg,
    mouseHide, saveMouseHide, updateSunriseSunset, sunriseTime, sunsetTime,
    showCloudLayer, toggleCloudLayer, showRadarLayer, toggleRadarLayer,
    refreshAllData
  ]);

  return (
    <AppContext.Provider value={defaultContext}>{children}</AppContext.Provider>
  );
}

AppContextProvider.propTypes = {
  children: PropTypes.oneOfType([
    PropTypes.arrayOf(PropTypes.node),
    PropTypes.node,
  ]).isRequired,
};
