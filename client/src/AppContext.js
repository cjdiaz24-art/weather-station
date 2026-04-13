import React, { createContext, useState, useCallback, useMemo } from "react";
import { getSettings } from "~/settings";
import PropTypes from "prop-types";
import { getCoordsFromApi } from "~/services/geolocation";
import axios from "axios";
import { 
  fetchHourlyWeatherData,
  fetchDailyWeatherData,
  fetchCurrentWeatherData,
  fetchSunriseSunsetData
} from "~/services/weatherService";

export const AppContext = createContext();

const TEMP_UNIT_STORAGE_KEY = "tempUnit";
const SPEED_UNIT_STORAGE_KEY = "speedUnit";
const LENGTH_UNIT_STORAGE_KEY = "lengthUnit";
const CLOCK_UNIT_STORAGE_KEY = "clockTime";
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

  const loadStoredData = useCallback(() => {
    const temp = window.localStorage.getItem(TEMP_UNIT_STORAGE_KEY);
    const speed = window.localStorage.getItem(SPEED_UNIT_STORAGE_KEY);
    const length = window.localStorage.getItem(LENGTH_UNIT_STORAGE_KEY);
    const clock = window.localStorage.getItem(CLOCK_UNIT_STORAGE_KEY);

    let mouseHide;
    try {
      mouseHide = JSON.parse(
        window.localStorage.getItem(MOUSE_HIDE_STORAGE_KEY)
      );
    } catch (e) {
      console.log("mouseHide", e);
    }

    setMouseHide(!!mouseHide);
    if (temp) {
      setTempUnit(temp);
    }
    if (speed) {
      setSpeedUnit(speed);
    }
    if (length) {
      setLengthUnit(length);
    }
    if (clock) {
      setClockTime(clock);
    }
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
    if (coords && mapGeo &&
        coords.latitude === mapGeo.latitude &&
        coords.longitude === mapGeo.longitude) {
      return;
    }
    updateCurrentWeatherData(coords);
    updateHourlyWeatherData(coords);
    updateDailyWeatherData(coords);
    setMapGeo(coords);
    setPanToCoords(coords);
  }, [mapGeo, updateCurrentWeatherData, updateHourlyWeatherData, updateDailyWeatherData]); // Satisfy deps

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
                if (!mapGeo ||
                    latLon.latitude !== mapGeo.latitude ||
                    latLon.longitude !== mapGeo.longitude) {
                  setMapGeo(latLon); //Set initial map coords to browser geolocation
                }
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

  const updateCurrentWeatherData = useCallback((coords, force = false) => {
    setCurrentWeatherDataErr(null);
    setCurrentWeatherDataErrMsg(null);
    
    return new Promise((resolve, reject) => {
      if (!coords) {
        setCurrentWeatherDataErr(true);
        return reject("No coords");
      }
      
      fetchCurrentWeatherData(coords, force)
        .then((res) => {
          if (!res) {
            return reject({ message: "No response" });
          }
          const { data } = res;
          setCurrentWeatherData(data);
          resolve(data);
        })
        .catch((err) => {
          setCurrentWeatherDataErr(true);
          if (err && err.message) {
            setCurrentWeatherDataErrMsg(err.message);
          }
          reject(err);
        });
    });
  }, []);

  const updateHourlyWeatherData = useCallback((coords, force = false) => {
    setHourlyWeatherDataErr(null);
    setHourlyWeatherDataErrMsg(null);
    
    return new Promise((resolve, reject) => {
      if (!coords) {
        setHourlyWeatherDataErr(true);
        return reject("No coords");
      }
      
      fetchHourlyWeatherData(coords, force)
        .then((data) => {
          setHourlyWeatherData(data);
          resolve(data);
        })
        .catch((err) => {
          setHourlyWeatherDataErr(true);
          if (err && err.message) {
            setHourlyWeatherDataErrMsg(err.message);
          }
          reject(err);
        });
    });
  }, []);

  const updateDailyWeatherData = useCallback((coords, force = false) => {
    setDailyWeatherDataErr(null);
    setDailyWeatherDataErrMsg(null);
    
    return new Promise((resolve, reject) => {
      if (!coords) {
        setDailyWeatherDataErr(true);
        return reject("No coords");
      }
      
      fetchDailyWeatherData(coords, force)
        .then((data) => {
          setDailyWeatherData(data);
          resolve(data);
        })
        .catch((err) => {
          setDailyWeatherDataErr(true);
          if (err && err.message) {
            setDailyWeatherDataErrMsg(err.message);
          }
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
      updateCurrentWeatherData(mapGeo, true);
      updateHourlyWeatherData(mapGeo, true);
      updateDailyWeatherData(mapGeo, true);
      updateSunriseSunset(mapGeo);
    }
  }, [mapGeo, updateCurrentWeatherData, updateHourlyWeatherData, updateDailyWeatherData, updateSunriseSunset]);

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
      axios
        .put("/settings", {
          weatherApiKey: weatherKey,
          mapApiKey: mapsKey,
          reverseGeoApiKey: geoKey,
          startingLat: lat,
          startingLon: lon,
        })
        .then((res) => {
          resolve(res);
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
    loadStoredData, clockTime, saveClockTime, saveSettingsToJson,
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
