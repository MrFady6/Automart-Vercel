const express = require("express");
const { CITIES } = require("../config/constants");

const router = express.Router();

const cityCoords = {
  Lahore: { lat: 31.5204, lon: 74.3587 },
  Karachi: { lat: 24.8607, lon: 67.0011 },
  Islamabad: { lat: 33.6844, lon: 73.0479 },
  Rawalpindi: { lat: 33.5651, lon: 73.0169 },
  Multan: { lat: 30.1575, lon: 71.5249 },
  Faisalabad: { lat: 31.4504, lon: 73.135 },
  Peshawar: { lat: 34.0151, lon: 71.5249 },
  Quetta: { lat: 30.1798, lon: 66.975 },
};

function distanceKm(a, b) {
  const rad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const haversine =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function nearestKnownCity(coords) {
  return Object.entries(cityCoords)
    .map(([city, point]) => ({ city, distanceKm: Math.round(distanceKm(coords, point)) }))
    .sort((left, right) => left.distanceKm - right.distanceKm)[0];
}

router.post("/nearest-city", async (req, res) => {
  const lat = Number(req.body?.lat);
  const lon = Number(req.body?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ message: "Latitude and longitude are required." });
  }

  let googleCity = "";
  if (process.env.GOOGLE_MAPS_API_KEY) {
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("latlng", `${lat},${lon}`);
    url.searchParams.set("key", process.env.GOOGLE_MAPS_API_KEY);

    try {
      const response = await fetch(url);
      const data = await response.json();
      const components = data.results?.flatMap((result) => result.address_components || []) || [];
      const cityComponent = components.find((component) =>
        component.types?.some((type) => ["locality", "administrative_area_level_2"].includes(type))
      );
      googleCity = cityComponent?.long_name || "";
    } catch {
      googleCity = "";
    }
  }

  const nearest = nearestKnownCity({ lat, lon });
  const matchedGoogleCity = CITIES.find((city) => city.toLowerCase() === googleCity.toLowerCase());

  res.json({
    city: matchedGoogleCity || nearest.city,
    source: matchedGoogleCity ? "google" : "nearest-known-city",
    distanceKm: nearest.distanceKm,
    googleCity,
  });
});

module.exports = router;
