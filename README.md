# Pi Weather Station

Based on the work of [Eric Lewin](https://github.com/elewin/pi-weather-station) and [Sean Riggs](https://github.com/seanriggs/pi-weather-station). This application is building on what they started.

A modern, responsive weather station application designed specifically for the Raspberry Pi with a 7-inch touchscreen. It provides real-time weather data, hourly/daily forecasts, and interactive radar maps.

## Features

- **Real-time Weather**: Current conditions including temperature, precipitation, and wind.
- **Detailed Forecasts**: Hourly and daily weather trends.
- **Interactive Radar**: Live weather radar maps powered by RainViewer and Mapbox.
- **Geocoding**: Automatic location detection or manual settings.
- **Customizable**: Easy configuration for location and API keys.

## Installation

Follow these steps to set up the weather station on your device. For production deployment, kiosk mode, and update instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).

### 1. Prerequisites

Ensure you have [Node.js](https://nodejs.org/) (v14 or later) and `npm` installed.

### 2. Clone the Repository

```bash
git clone https://gitlab.com/cjdiaz24/weather-station.git
cd weather-station
```

### 3. Install Dependencies

Install the server dependencies in the root directory:

```bash
npm install
```

Install the client dependencies in the `client` directory:

```bash
cd client
npm install
cd ..
```

### 4. Configuration

Copy the example environment file and add your API keys:

```bash
cp .env.example .env
```

Edit the `.env` file with your credentials:

- `CLIMACELL_API_KEY`: Get from [Tomorrow.io](https://app.tomorrow.io/) (used for legacy support/mapping)
- `OPEN_METEO_API`: Used for primary weather data (No API key required)
- `MAP_API_KEY`: Get from [Mapbox](https://www.mapbox.com/)
- `REVERSE_GEO_API_KEY`: Get from [LocationIQ](https://locationiq.com/)
- `DEFAULT_LAT`: The starting latitude for your weather station (e.g., `26.133969`)
- `DEFAULT_LON`: The starting longitude for your weather station (e.g., `-80.113100`)

You can also initialize your settings by copying the settings example:

```bash
cp settings.example.json settings.json
```

### 5. Build the Client

Compile the frontend assets:

```bash
cd client
npm run prod
cd ..
```

### 6. Start the Station

Start the server:

```bash
npm start
```

The application will be available at `http://localhost:8095`.

---

## API Endpoints

The backend server acts as a proxy to handle external API requests securely and manage local settings.

### Local Server Endpoints

| Endpoint                        | Method   | Description                                         |
| :------------------------------ | :------- | :-------------------------------------------------- |
| `/settings`                     | `GET`    | Retrieve the current application settings.          |
| `/settings`                     | `POST`   | Create a new settings file.                         |
| `/settings`                     | `PUT`    | Replace the entire settings configuration.          |
| `/setting`                      | `PATCH`  | Update a specific setting field.                    |
| `/setting`                      | `DELETE` | Remove a setting field.                             |
| `/geolocation`                  | `GET`    | Get current IP-based coordinates.                   |
| `/api/weather`                  | `POST`   | Fetch base weather data (requires lat/lon in body). |
| `/api/weather/hourly`           | `POST`   | Fetch hourly forecast data.                         |
| `/api/weather/daily`            | `POST`   | Fetch daily forecast data.                          |
| `/api/weather/current`          | `POST`   | Fetch realtime weather data.                        |
| `/api/weather/sunrise-sunset`   | `GET`    | Proxy for sunrise and sunset times.                 |
| `/api/weather/reverse-geocode`  | `GET`    | Proxy for reverse geocoding services.               |
| `/api/weather/radar-timestamps` | `GET`    | Fetch latest radar map timestamps from RainViewer.  |

### External APIs Used

The application integrates with several industry-leading weather and mapping services:

- **[Open-Meteo](https://open-meteo.com/)**: Primary provider for high-resolution, open-source weather data and forecasts.
- **[Tomorrow.io](https://www.tomorrow.io/)**: Provides supplemental weather data and weather code mapping.
- **[Mapbox](https://www.mapbox.com/)**: Powers the map visuals and tile rendering.
- **[RainViewer](https://www.rainviewer.com/api.html)**: Provides radar data and weather map layers.
- **[Sunrise-Sunset.org](https://sunrise-sunset.org/api)**: Used for calculating solar cycles.
- **[LocationIQ](https://locationiq.com/)**: Handles reverse geocoding to turn coordinates into city names.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
