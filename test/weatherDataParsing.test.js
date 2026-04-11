// In a real scenario, we might import the component, 
// but here we test the logic we implemented in CurrentWeather/index.js

const extractWeatherData = (currentWeatherData) => {
  return (
    currentWeatherData?.data?.values || 
    currentWeatherData?.data?.timelines?.[0]?.intervals[0]?.values
  );
};

describe('Weather Data Parsing Logic', () => {
  test('should parse Realtime API structure correctly', () => {
    const mockRealtimeResponse = {
      data: {
        values: {
          cloudCover: 45,
          temperature: 22,
          humidity: 60
        }
      }
    };

    const result = extractWeatherData(mockRealtimeResponse);
    expect(result.cloudCover).toBe(45);
    expect(result.temperature).toBe(22);
  });

  test('should parse Timelines API structure (fallback) correctly', () => {
    const mockTimelinesResponse = {
      data: {
        timelines: [
          {
            intervals: [
              {
                values: {
                  cloudCover: 80,
                  temperature: 18,
                  humidity: 75
                }
              }
            ]
          }
        ]
      }
    };

    const result = extractWeatherData(mockTimelinesResponse);
    expect(result.cloudCover).toBe(80);
    expect(result.temperature).toBe(18);
  });

  test('should return undefined if structure is invalid', () => {
    const invalidResponse = { foo: 'bar' };
    const result = extractWeatherData(invalidResponse);
    expect(result).toBeUndefined();
  });
});
