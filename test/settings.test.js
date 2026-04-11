const fs = require('fs');
const path = require('path');

// Test to verify settings file has correct default coordinates
describe('Settings File', () => {
  test('should have correct default coordinates for Sunrise, FL', () => {
    const settingsPath = path.join(__dirname, '../settings.json');
    const settingsContent = fs.readFileSync(settingsPath, 'utf8');
    const settings = JSON.parse(settingsContent);
    
    // Check that coordinates match Sunrise, FL
    expect(settings.startingLat).toBe('26° 08\' 2.29" N');
    expect(settings.startingLon).toBe('-80° 06\' 47.16" W');
  });
});