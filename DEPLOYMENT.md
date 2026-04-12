# Deployment Guide

This document outlines the steps to deploy the Pi Weather Station for continuous, production-level use.

## 1. Preparation
Ensure you have followed the [Installation](README.md#installation) steps in the main README first.

### Key Deployment Checklist:
- [ ] API keys configured in `.env`
- [ ] Client built with `npm run prod` inside the `client` directory
- [ ] Server tested manually with `npm start`

---

## 2. Running as a Background Service
To ensure the application stays running after you close your terminal or if the system reboots, choose one of the following methods:

### Option A: Using PM2 (Recommended)
PM2 is a production process manager for Node.js.

1. **Install PM2 globally:**
   ```bash
   sudo npm install -g pm2
   ```

2. **Start the application:**
   ```bash
   pm2 start server/index.js --name "weather-station"
   ```

3. **Set up auto-resume on boot:**
   ```bash
   pm2 save
   pm2 startup
   ```
   *Follow the command output from `pm2 startup` to complete the setup.*

---

### Option B: Using systemd (Native Linux)
1. **Create a service file:**
   ```bash
   sudo nano /etc/systemd/system/weather-station.service
   ```

2. **Paste the following configuration** (update `/home/pi/weather-station` to your actual path):
   ```ini
   [Unit]
   Description=Pi Weather Station
   After=network.target

   [Service]
   Type=simple
   User=pi
   WorkingDirectory=/home/pi/weather-station
   ExecStart=/usr/bin/node /home/pi/weather-station/server/index.js
   Restart=on-failure

   [Install]
   WantedBy=multi-user.target
   ```

3. **Enable and start:**
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable weather-station
   sudo systemctl start weather-station
   ```

---

## 3. Raspberry Pi "Kiosk Mode"
To have the weather station automatically open on the touchscreen upon boot:

1. **Install required tools:**
   ```bash
   sudo apt-get update
   sudo apt-get install x11-xserver-utils xdotool unclutter
   ```

2. **Edit the autostart file:**
   ```bash
   mkdir -p ~/.config/lxsession/LXDE-pi
   nano ~/.config/lxsession/LXDE-pi/autostart
   ```

3. **Add these lines:**
   ```text
   @xset s off
   @xset -dpms
   @xset s noblank
   @unclutter -idle 0.1 -root
   @chromium-browser --noerrdialogs --disable-infobars --kiosk http://localhost:8095
   ```

4. **Reboot:**
   ```bash
   sudo reboot
   ```

---

## 4. Updating the Application
When a new version of the weather station is released, follow these steps to update your instance while preserving your settings:

1. **Pull the latest changes:**
   ```bash
   git pull origin main
   ```

2. **Update dependencies:**
   ```bash
   npm install
   cd client && npm install && cd ..
   ```

3. **Rebuild the client:**
   ```bash
   cd client && npm run prod && cd ..
   ```

4. **Restart the service:**
   - If using **PM2**: `pm2 restart weather-station`
   - If using **systemd**: `sudo systemctl restart weather-station`

---

## 5. Docker Deployment
If you prefer using Docker, refer to the [Docker README](Docker%20Image/Docker-ReadMe.md) for instructions on using Docker Compose. For updates with Docker, you typically run:
```bash
docker-compose pull
docker-compose up -d
```
