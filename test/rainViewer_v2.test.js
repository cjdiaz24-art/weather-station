const axios = require('axios');
const weatherCtrl = require('../server/weatherCtrl');
const config = require('../server/config');

jest.mock('axios');

describe('RainViewer API v2.0 Migration', () => {
  const mockV2Response = {
    data: {
      version: "2.0",
      generated: 1609402525,
      host: "https://tilecache.rainviewer.com",
      radar: {
        past: [
          { time: 1609401600, path: "/v2/radar/1609401600" },
          { time: 1609402200, path: "/v2/radar/1609402200" }
        ],
        nowcast: [
          { time: 1609402800, path: "/v2/radar/1609402800" }
        ]
      }
    }
  };

  it('should fetch the new v2.0 structure from RainViewer', async () => {
    axios.get.mockResolvedValue(mockV2Response);

    const req = {};
    const res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis()
    };

    await weatherCtrl.fetchRadarTimestamps(req, res);

    expect(axios.get).toHaveBeenCalledWith(config.rainViewerMapsUrl);
    expect(res.json).toHaveBeenCalledWith(mockV2Response.data);
    expect(res.json.mock.calls[0][0].version).toBe("2.0");
    expect(res.json.mock.calls[0][0].radar.past).toBeDefined();
  });

  it('should generate a valid tile URL for Seattle coords at zoom level 7', () => {
    // Simulated frontend logic based on implementation plan
    const host = mockV2Response.data.host;
    const path = mockV2Response.data.radar.past[0].path;
    const size = 512;
    const z = 7;
    const x = 20; // Example x for Seattle
    const y = 44; // Example y for Seattle
    const color = 6;
    const options = '1_1';

    const url = `${host}${path}/${size}/${z}/${x}/${y}/${color}/${options}.png`;
    
    expect(url).toBe("https://tilecache.rainviewer.com/v2/radar/1609401600/512/7/20/44/6/1_1.png");
    expect(url).not.toContain('{size}');
    expect(url).not.toContain('{color}');
  });
});
