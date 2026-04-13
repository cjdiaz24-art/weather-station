import React, {
  useEffect,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { Map, TileLayer, AttributionControl, Marker } from "react-leaflet";
import PropTypes from "prop-types";
import { AppContext } from "~/AppContext";
import debounce from "debounce";
import axios from "axios";
import styles from "./styles.css";

/**
 * Weather map
 *
 * @param {Object} props
 * @param {Number} props.zoom zoom level
 * @param {Boolean} [props.dark] dark mode
 * @returns {JSX.Element} Weather map
 */
const WeatherMap = ({ zoom, dark }) => {
  const MAP_CLICK_DEBOUNCE_TIME = 200; //ms
  const {
    setMapPosition,
    panToCoords,
    setPanToCoords,
    browserGeo,
    mapGeo,
    mapApiKey,
    getMapApiKey,
    markerIsVisible,
    animateWeatherMap,
    weatherApiKey,
    showCloudLayer,
    showRadarLayer
  } = useContext(AppContext);
  const mapRef = useRef();

  const mapClickHandler = useMemo(
    () =>
      debounce((e) => {
        const { lat: latitude, lng: longitude } = e.latlng;
        const newCoords = { latitude, longitude };
        setMapPosition(newCoords);
      }, MAP_CLICK_DEBOUNCE_TIME),
    [setMapPosition]
  );

  const [mapTimestamps, setMapTimestamps] = useState(null);
  const [mapHost, setMapHost] = useState(null);
  const [mapTimestamp, setMapTimestamp] = useState(null);
  const [currentMapTimestampIdx, setCurrentMapTimestampIdx] = useState(0);

  const MAP_TIMESTAMP_REFRESH_FREQUENCY = 1000 * 60 * 30; //update every 30 minutes
  const MAP_CYCLE_RATE = 1000; //ms

  const getMapApiKeyCallback = useCallback(() => getMapApiKey(), [
    getMapApiKey,
  ]);

  useEffect(() => {
    getMapApiKeyCallback().catch((err) => {
      console.log("err!", err);
    });

    const updateTimeStamps = () => {
      getMapTimestamps()
        .then((res) => {
          // console.log("[Map Debug] Radar metadata v2 retrieved:", res);
          if (res && res.radar) {
            setMapHost(res.host);
            const frames = [...(res.radar.past || []), ...(res.radar.nowcast || [])];
            setMapTimestamps(frames);
          }
        })
        .catch((err) => {
          console.error("[Map Debug] Error fetching radar timestamps:", err);
        });
    };

    const mapTimestampsInterval = setInterval(
      updateTimeStamps,
      MAP_TIMESTAMP_REFRESH_FREQUENCY
    );
    updateTimeStamps(); //initial update
    return () => {
      clearInterval(mapTimestampsInterval);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Pan the screen to a a specific location when `panToCoords` is updated with grid coordinates
  useEffect(() => {
    if (panToCoords && mapRef.current) {
      const { leafletElement } = mapRef.current;
      leafletElement.panTo([panToCoords.latitude, panToCoords.longitude]);
      setPanToCoords(null); //reset back to null so we can observe a change next time its fired for the same coords
    }
  }, [panToCoords, mapRef]); // eslint-disable-line react-hooks/exhaustive-deps

  const { latitude, longitude } = browserGeo || {};

  useEffect(() => {
    if (mapTimestamps && mapTimestamps.length > 0) {
      const frame = mapTimestamps[currentMapTimestampIdx];
      const path = frame ? frame.path : null;
      // console.log(`[Map Debug] Current radar frame path updated to: ${path} (index: ${currentMapTimestampIdx})`);
      setMapTimestamp(path);

      if (path && mapHost) {
        // Log a real working example for Seattle at zoom 7
        // const exampleUrl = `${mapHost}${path}/512/7/20/44/6/1_1.png`;
        // console.log(`[Map Debug] Example working RainViewer URL (Seattle vicinity): ${exampleUrl}`);
      }
    }
  }, [currentMapTimestampIdx, mapTimestamps, mapHost]);

  // cycle through weather maps when animated is enabled
  useEffect(() => {
    if (mapTimestamps) {
      if (animateWeatherMap) {
        const interval = setInterval(() => {
          let nextIdx;
          if (currentMapTimestampIdx + 1 >= mapTimestamps.length) {
            nextIdx = 0;
          } else {
            nextIdx = currentMapTimestampIdx + 1;
          }
          setCurrentMapTimestampIdx(nextIdx);
        }, MAP_CYCLE_RATE);
        return () => {
          clearInterval(interval);
        };
      } else {
        setCurrentMapTimestampIdx(mapTimestamps.length - 1);
      }
    }
  }, [currentMapTimestampIdx, animateWeatherMap, mapTimestamps]);

  if (!hasVal(latitude) || !hasVal(longitude) || !zoom || !mapApiKey) {
    return (
      <div className={`${styles.noMap} ${dark ? styles.dark : styles.light}`}>
        <div>Cannot retrieve map data.</div>
        <div>Did you enter an API key?</div>
      </div>
    );
  }
  const markerPosition = mapGeo ? [mapGeo.latitude, mapGeo.longitude] : null;

  return (
    <Map
      ref={mapRef}
      center={[latitude, longitude]}
      zoom={zoom}
      style={{ width: "100%", height: "100%" }}
      attributionControl={false}
      touchZoom={true}
      dragging={true}
      fadeAnimation={false}
      onClick={mapClickHandler}
    >
      <AttributionControl position={"bottomleft"} />
      <TileLayer
        attribution='© <a href="https://www.mapbox.com/feedback/">Mapbox</a>'
        url={`https://api.mapbox.com/styles/v1/mapbox/${
          dark ? "dark-v10" : "light-v10"
        }/tiles/{z}/{x}/{y}?access_token={apiKey}`}
        apiKey={mapApiKey}
      />
      {mapTimestamp && mapHost ? (
        <TileLayer
          attribution='<a href="https://www.rainviewer.com/">RainViewer</a>'
          url={`${mapHost}${mapTimestamp}/512/{z}/{x}/{y}/6/1_1.png`}
          opacity={0.5}
          maxNativeZoom={7}
          maxZoom={20}
        />
      ) : null}
      {showCloudLayer && weatherApiKey ? (
        <TomorrowIoLayer 
          field="cloudCover" 
          apiKey={weatherApiKey} 
          opacity={0.5}
        />
      ) : null}
      {showRadarLayer && weatherApiKey ? (
        <TomorrowIoLayer 
          field="precipitationIntensity" 
          apiKey={weatherApiKey} 
          opacity={0.6}
        />
      ) : null}
      {/* 
        DEBUG LAYER: Enable this to verify that Tomorrow.io tiles are loading.
        Temperature should be visible globally.
      */}
      {showCloudLayer && weatherApiKey ? (
        <TomorrowIoLayer 
          field="temperature" 
          apiKey={weatherApiKey} 
          opacity={0.3}
        />
      ) : null}
      {markerIsVisible && markerPosition ? (
        <Marker position={markerPosition} opacity={0.65}></Marker>
      ) : null}
    </Map>
  );
};

WeatherMap.propTypes = {
  zoom: PropTypes.number.isRequired,
  dark: PropTypes.bool,
};

/**
 * Weather layer
 *
 * @param {Object} props
 * @param {String} props.layer
 * @param {String} props.weatherApiKey
 * @returns {JSX.Element} Weather layer
 */
const WeatherLayer = ({ layer, weatherApiKey }) => {
  return (
    <TileLayer
      attribution='&amp;copy <a href="https://openweathermap.org/">OpenWeather</a>'
      url={`https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=${weatherApiKey}`}
      apiKey
    />
  );
};

WeatherLayer.propTypes = {
  layer: PropTypes.string.isRequired,
  weatherApiKey: PropTypes.string,
};

/**
 * Determines if truthy, but returns true for 0
 *
 * @param {*} i
 * @returns {Boolean} If truthy or zero
 */
function hasVal(i) {
  return !!(i || i === 0);
}

/**
 * Tomorrow.io Map Layer
 * 
 * @param {Object} props
 * @param {String} props.field field to display (e.g. cloudCover)
 * @param {String} props.apiKey api key
 * @param {Number} [props.opacity] opacity
 * @returns {JSX.Element} Tomorrow.io Layer
 */
const TomorrowIoLayer = ({ field, apiKey, opacity = 0.5 }) => {
  return (
    <TileLayer
      attribution='&amp;copy <a href="https://www.tomorrow.io/">Tomorrow.io</a>'
      url={`https://api.tomorrow.io/v4/map/tile/{z}/{x}/{y}/${field}/now.png?apikey=${apiKey}`}
      opacity={opacity}
    />
  );
};

TomorrowIoLayer.propTypes = {
  field: PropTypes.string.isRequired,
  apiKey: PropTypes.string.isRequired,
  opacity: PropTypes.number,
};

/**
 * Get timestamps for weather map
 *
 * @returns {Promise} Promise of timestamps
 */
function getMapTimestamps() {
  return new Promise((resolve, reject) => {
    axios
      .get("/api/weather/radar-timestamps")
      .then((res) => {
        resolve(res.data);
      })
      .catch((err) => {
        reject(err);
      });
  });
}

export default WeatherMap;
