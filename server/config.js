/**
 * Configuration for API URLs
 */
const config = {
  tomorrowApiBase: "https://api.tomorrow.io/v4/timelines",
  tomorrowRealtimeApiBase: "https://api.tomorrow.io/v4/weather/realtime",
  tomorrowForecastApiBase: "https://api.tomorrow.io/v4/weather/forecast",
  tomorrowMapApiBase: "https://api.tomorrow.io/v4/map/tile",
  sunriseSunsetApiBase: "https://api.sunrise-sunset.org/json",
  geoIpApiBase: "https://freegeoip.app/json/",
  mapboxApiBase: "https://api.mapbox.com/styles/v1/mapbox/",
  locationIqApiBase: "https://us1.locationiq.com/v1/reverse.php",
  rainViewerApiBase: "https://tilecache.rainviewer.com/v2/radar/",
  rainViewerMapsUrl: "https://api.rainviewer.com/public/weather-maps.json",
  openMeteoApiBase: "https://api.open-meteo.com/v1/forecast"
};

module.exports = config;
