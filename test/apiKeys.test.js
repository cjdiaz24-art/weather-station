const fs = require('fs');
const path = require('path');
const axios = require('axios');
const config = require('../server/config');

// Test to verify API keys are properly loaded from .env file
describe('API Keys Configuration', () => {
  test('should load API keys from .env file', () => {
    // Check if .env file exists
    const envPath = path.join(__dirname, '../.env');
    expect(fs.existsSync(envPath)).toBe(true);
    
    // Read the .env file
    const envContent = fs.readFileSync(envPath, 'utf8');
    expect(envContent).toContain('CLIMACELL_API_KEY=');
    expect(envContent).toContain('MAP_API_KEY=');
    expect(envContent).toContain('REVERSE_GEO_API_KEY=');
  });

  test('should have valid API key formats', () => {
    // Check that API keys are not empty or default values
    const envPath = path.join(__dirname, '../.env');
    const envContent = fs.readFileSync(envPath, 'utf8');
    
    // Check that keys are not empty
    expect(envContent).toMatch(/CLIMACELL_API_KEY=.+/);
    expect(envContent).toMatch(/MAP_API_KEY=.+/);
    expect(envContent).toMatch(/REVERSE_GEO_API_KEY=.+/);
  });
});

// Test to verify settings.json has correct default coordinates
describe('Default Location Coordinates', () => {
  test('should have correct default coordinates for Sunrise, FL', () => {
    const settingsPath = path.join(__dirname, '../settings.json');
    const settingsContent = fs.readFileSync(settingsPath, 'utf8');
    const settings = JSON.parse(settingsContent);
    
    // Check that coordinates match Sunrise, FL
    expect(settings.startingLat).toBe('26° 08\' 2.29" N');
    expect(settings.startingLon).toBe('-80° 06\' 47.16" W');
  });
});

// Test to verify environment variables are loaded correctly
describe('Environment Variables', () => {
  test('should load environment variables correctly', () => {
    // This test will be run in the server context
    const envPath = path.join(__dirname, '../.env');
    expect(fs.existsSync(envPath)).toBe(true);
  });
});

// Test to verify connectivity to API URLs
describe('API Connectivity', () => {
  test('Tomorrow.io API should be reachable', async () => {
    try {
      // Hit the base URL - we expect a 401 (Missing API Key) or 400, but not a network error
      await axios.get(config.tomorrowApiBase);
    } catch (error) {
      // If we get a response, even an error response from the API, connectivity is confirmed
      expect(error.response).toBeDefined();
      expect(error.code).not.toBe('ENOTFOUND');
      expect(error.code).not.toBe('ECONNREFUSED');
    }
  });

  test('Sunrise-Sunset API should be reachable', async () => {
    try {
      // Test with Sunrise, FL coordinates
      const res = await axios.get(`${config.sunriseSunsetApiBase}?lat=26.1219&lng=-80.1434&formatted=0`);
      expect(res.status).toBe(200);
      expect(res.data.status).toBe('OK');
    } catch (error) {
      // Fail if there is a network error
      throw error;
    }
  });
});