const axios = require('axios');
process.env.CLIMACELL_API_KEY = 'test_api_key';
const weatherCtrl = require('../server/weatherCtrl');
const config = require('../server/config');

jest.mock('axios');

describe('Weather Controller - Realtime API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CLIMACELL_API_KEY = 'test_api_key';
  });

  test('fetchCurrentWeatherData should call Tomorrow.io Realtime endpoint', async () => {
    const req = {
      body: {
        latitude: 26.1219,
        longitude: -80.1434
      }
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    const mockResponse = {
      data: {
        data: {
          values: {
            temperature: 25,
            cloudCover: 10,
            weatherCode: 1000
          }
        }
      }
    };

    axios.get.mockResolvedValue(mockResponse);

    await weatherCtrl.fetchCurrentWeatherData(req, res);

    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('location=26.1219%2C-80.1434')
    );
    expect(res.json).toHaveBeenCalledWith(mockResponse.data);
    
    // Extra verification for the data itself
    const responseData = res.json.mock.calls[0][0];
    expect(responseData.data.values.cloudCover).toBe(10);
  });
});
