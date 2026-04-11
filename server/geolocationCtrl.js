const axios = require("axios");
const config = require("./config");

/**
 * Gets coordinates from an external API
 *
 */
function getCoords(req, res) {
  axios
    .get(config.geoIpApiBase)
    .then((result) => {
      return res.status(result.status).json(result.data).end();
    })
    .catch((err) => {      
      return res.status(500).json(err).end();
    });
}

module.exports = {
  getCoords,
};
