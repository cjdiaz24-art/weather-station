const axios = require('axios');
require('dotenv').config();

axios.get(`https://api.tomorrow.io/v4/weather/realtime?location=26.13,-80.11&apikey=${process.env.CLIMACELL_API_KEY}`)
  .then(res => {
    console.log("Headers:");
    console.log(res.headers);
  })
  .catch(err => {
    if (err.response) {
      console.log("Error status:", err.response.status);
      console.log("Error Headers:");
      console.log(err.response.headers);
      console.log("Error body:", err.response.data);
    } else {
      console.error(err);
    }
  });
