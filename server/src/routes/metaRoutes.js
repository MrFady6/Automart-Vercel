const express = require("express");
const { BRANDS, CITIES, CITY_COORDINATES } = require("../config/constants");

const router = express.Router();

router.get("/", async (req, res) => {
  res.json({
    brands: BRANDS,
    cities: CITIES,
    cityCoordinates: CITY_COORDINATES,
    bodyTypes: ["Sedan", "SUV", "Hatchback", "Pickup", "Coupe"],
    fuels: ["Petrol", "Diesel", "Hybrid", "Electric"],
    transmissions: ["Automatic", "Manual"],
  });
});

module.exports = router;
