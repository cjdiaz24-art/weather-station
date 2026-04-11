
# Pi Weather Station

This is a weather station designed to be used with a Raspberry Pi on the official 7" 800x480 touchscreen.

![pws-screenshot3](https://user-images.githubusercontent.com/15202038/91359998-4625bb80-e7bb-11ea-937e-c87eede41f35.JPG)

The weather station will require you to have API keys from [Mapbox](https://www.mapbox.com/) and [Tomorrow.io](https://www.tomorrow.io/). Optionally, you can use an API key from [LocationIQ](https://locationiq.com/) to perform reverse geocoding.

Weather maps are provided by the [RainViewer](https://www.rainviewer.com/) API, which generously does not require an [API key](https://www.rainviewer.com/api.html).

Sunrise and Sunset times are provided by [Sunrise-Sunset](https://sunrise-sunset.org/), which generously does not require an [API key](https://sunrise-sunset.org/api).

See it in action [here](https://www.youtube.com/watch?v=dvM6cyqYSw8).

> [!IMPORTANT]
> Be mindful of the plan limits for your API keys and understand the terms of each provider, as scrolling around the map and selecting different locations will incur API calls for every location. Additionally, the weather station will periodically make additional api calls to get weather updates throughout the day.

# v2.1.0 (Latest)

- **API Migration**: Successfully migrated from ClimaCell to the new **Tomorrow.io** API.
- **Secure Proxying**: All weather and sunrise/sunset data are now proxied through the Node.js backend to prevent CORS issues.
- **Improved Config**: Centralized all base API URLs in `server/config.js`.

# Installation & Setup

> [!NOTE]
> You will need to have [Node.js](https://nodejs.org/) installed on your machine.

### 1. Clone the repository
```bash
git clone https://github.com/SeanRiggs/pi-weather-station.git
cd pi-weather-station
```

### 2. Install dependencies
Install the server-side dependencies in the root directory:
```bash
npm install
```

### 3. Configure API Keys
Copy the `.env.example` file to `.env` and add your API keys:
```bash
cp .env.example .env
```
Open `.env` and provide your keys for Tomorrow.io and Mapbox.

### 4. Build the Frontend (Optional for Development)
If you modify the client-side code, you'll need to rebuild the application. Move into the `client` directory and run the build:
```bash
cd client
npm install
npm run prod
cd ..
```

### 5. Start the Server
Start the weather station with:
```bash
npm start
```

### 6. Access the Dashboard
The server starts on port **8095** by default. Open your browser to:
`http://localhost:8095`

### 7. Network Access
By default, the app is accessible to your entire network (at your own risk!). This is configured in `/server/index.js` using `app.listen(PORT, "0.0.0.0", ...)`. To restrict access to `localhost` only, change `"0.0.0.0"` back to `"localhost"`.

# Settings

- Your API keys are saved locally (in plain text) to `settings.json` when updated via the UI.
- The server will attempt to get your default location automatically. You can explicitly set your coordinates in the settings menu (tap the gear icon in the lower-right corner).
- To hide the mouse cursor when using a touch screen, set `Hide Mouse` to `On` in the settings.

# API Key URLs and Locations

The application requires API keys from the following services:

1. **[Mapbox](https://www.mapbox.com/)** - For map display
2. **[Tomorrow.io](https://www.tomorrow.io/)** - For weather data
3. **[LocationIQ](https://locationiq.com/)** - For reverse geocoding (optional)

## Default Location Coordinates

The default location is set to Sunrise, FL:
- **Latitude**: 26° 08' 2.29" N
- **Longitude**: -80° 06' 47.16" W

# Hosting with Docker

Pi Weather Station is available as a Docker Image. See the [ReadME here](https://github.com/SeanRiggs/pi-weather-station/blob/master/Docker%20Image/Docker-ReadMe.md) for more details on hosting for AMD64 and ARM infrastructures.

# License

The MIT License (MIT) - Copyright (c) 2020 Eric Lewin
