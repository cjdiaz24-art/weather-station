# Weather Station - Docker Deployment Guide

This guide explains how to build, run, and deploy the Weather Station application using Docker. The Docker setup is optimized for size and supports multiple architectures, including ARM (e.g., Raspberry Pi) and AMD64.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/) (included in Docker Desktop)

## Setup Instructions

### 1. Environment Variables

The application requires several environment variables for API keys and configuration. You must provide these at runtime via a `.env` file.

1. Create a `.env` file in the root directory (copy from `.env.example` if available).
2. Fill in the required keys:
   ```env
   # Example keys (Replace with your own)
   WEATHER_API_KEY=your_key_here
   GEOLOCATION_API_KEY=your_key_here
   # ... other keys
   ```

> [!CAUTION]
> Never commit your `.env` file to version control. The included `.dockerignore` file is configured to exclude it from the built image for security.

### 2. Running with Docker Compose (Recommended)

Docker Compose is the easiest way to launch the application.

```bash
# Build and start the container in detached mode
docker-compose up --build -d
```

The application will be accessible at [http://localhost:8095](http://localhost:8095).

### 3. Manual Build and Run

If you prefer to use the Docker CLI directly:

**Build for your local architecture:**
```bash
docker build -t weather-station .
```

**Run the container:**
```bash
docker run -p 8095:8095 --env-file .env weather-station
```

## Multi-Architecture Builds

This project supports multi-platform builds using `docker buildx`. This is useful if you want to build on a desktop (AMD64) but run on a Raspberry Pi (ARM).

```bash
# Create a new builder that supports multi-arch
docker buildx create --use

# Build and push to a registry (ARM64 and AMD64)
docker buildx build --platform linux/amd64,linux/arm64 -t your-username/weather-station:latest --push .
```

## Project Structure

- **Dockerfile**: Multi-stage build process.
  - **Stage 1 (Building)**: Compiles the React frontend.
  - **Stage 2 (Running)**: Sets up the Node.js production server and serves the compiled assets.
- **docker-compose.yml**: Orchestrates the container and environment handling.
- **.dockerignore**: Ensures only necessary files are included in the build context.

## Troubleshooting

- **Port in use**: If port 8095 is already taken, you can change the port mapping in `docker-compose.yml`.
- **Missing API Keys**: If the application loads but shows no data, verify that your `.env` file contains all required API keys.
- **ARM Compatibility**: Ensure you are using the correct `linux/arm64` platform tag if building specifically for Raspberry Pi OS (64-bit).
