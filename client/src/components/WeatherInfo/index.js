import React, { useEffect, useContext, useState, useCallback } from "react";
import Spinner from "~/components/Spinner";
import { AppContext } from "~/AppContext";
import styles from "./styles.css";
import LocationName from "~/components/LocationName";
import CurrentWeather from "~/components/CurrentWeather";
import DailyChart from "~/components/weatherCharts/DailyChart";
import HourlyChart from "~/components/weatherCharts/HourlyChart";

const WEATHER_DATA_UPDATE_INTERVAL = 30 * 60 * 1000; // Total refresh every 30 minutes

/**
 * Displays weather info
 *
 * @returns {JSX.Element} Clock component
 */
const WeatherInfo = () => {
  const {
    getWeatherApiKey,
    getReverseGeoApiKey,
    reverseGeoApiKey,
    updateAllWeatherData,
    mapGeo,
    weatherApiKey,
    currentWeatherDataErr,
    currentWeatherDataErrMsg,
    darkMode,
    setSettingsMenuOpen,
    currentWeatherData,
    updateSunriseSunset,
  } = useContext(AppContext);

  const [weatherUpdateInterval, setWeatherUpdateInterval] = useState(null);
  const [err, setErr] = useState(null);

  const weatherUpdateCb = useCallback(() => {
    if (mapGeo) {
      updateAllWeatherData(mapGeo).catch((err) => {
        console.log("Weather update error:", err);
      });
      updateSunriseSunset(mapGeo).catch((err) => {
        console.log("Sunrise/sunset update error:", err);
      });
    }
  }, [updateAllWeatherData, updateSunriseSunset, mapGeo]);

  useEffect(() => {
    setErr(false);
    if (!weatherApiKey) {
      getWeatherApiKey().catch((err) => {
        console.log("error getting weather api key:", err);
        setErr(true);
        setSettingsMenuOpen(true);
      });
    }
    if (!reverseGeoApiKey) {
      getReverseGeoApiKey().catch((err) => {
        console.log("error getting reverse geo api key:", err);
      });
    }
  }, [weatherApiKey, reverseGeoApiKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (weatherUpdateInterval) {
      clearInterval(weatherUpdateInterval);
      setWeatherUpdateInterval(null);
    }

    if (weatherApiKey && mapGeo) {
      // Initial fetch
      weatherUpdateCb();
      
      // Set interval for subsequent fetches
      const interval = setInterval(weatherUpdateCb, WEATHER_DATA_UPDATE_INTERVAL);
      setWeatherUpdateInterval(interval);
    }

    return () => {
      if (weatherUpdateInterval) {
        clearInterval(weatherUpdateInterval);
      }
    };
  }, [weatherApiKey, mapGeo, weatherUpdateCb]); // eslint-disable-line react-hooks/exhaustive-deps

  if (currentWeatherData) {
    return (
      <div className={styles.container}>
        <div className={styles.location}>
          <LocationName />
        </div>
        <div>
          <CurrentWeather />
        </div>
        <div className={styles.weatherChart}>
          <HourlyChart />
        </div>
        <div className={styles.weatherChart}>
          <DailyChart />
        </div>
      </div>
    );
  } else if (currentWeatherData || currentWeatherDataErr || err) {
    return (
      <div
        className={`${styles.errContainer} ${
          darkMode ? styles.dark : styles.light
        }`}
      >
        <div>Could not retrieve weather data.</div>
        <div>Is your weather API key valid?</div>
        {currentWeatherDataErr ? (
          <div className={styles.message}>{currentWeatherDataErrMsg}</div>
        ) : null}
      </div>
    );
  } else {
    return (
      <div className={styles.loadingContainer}>
        <Spinner size={"20px"} color={darkMode ? "#f6f6f444" : "#3a393844"} />
      </div>
    );
  }
};

export default WeatherInfo;
