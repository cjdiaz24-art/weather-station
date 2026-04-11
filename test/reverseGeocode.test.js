const axios = require('axios');
process.env.REVERSE_GEO_API_KEY = 'test_reverse_geo_key';
const weatherCtrl = require('../server/weatherCtrl');
const config = require('../server/config');

jest.mock('axios');

describe('Weather Controller - Reverse Geocode Proxy', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.REVERSE_GEO_API_KEY = 'test_reverse_geo_key';
  });

  test('fetchReverseGeocode should call LocationIQ endpoint with proxy parameters', async () => {
    const req = {
      query: {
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
        address: {
          city: 'Sunrise',
          state: 'Florida',
          country: 'USA'
        }
      }
    };

    axios.get.mockResolvedValue(mockResponse);

    await weatherCtrl.fetchReverseGeocode(req, res);

    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('us1.locationiq.com/v1/reverse.php')
    );
    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('lat=26.1219')
    );
    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('lon=-80.1434')
    );
    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('key=test_reverse_geo_key')
    );
    expect(res.json).toHaveBeenCalledWith(mockResponse.data);
  });

  test('fetchReverseGeocode should return 400 if coordinates are missing', async () => {
    const req = { query: {} };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    await weatherCtrl.fetchReverseGeocode(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Latitude and longitude are required' });
  });
});
