const express = require("express");
const Listing = require("../models/Listing");

const router = express.Router();

const brandFactor = {
  Toyota: 1.08,
  Honda: 1.07,
  Suzuki: 0.92,
  Kia: 1.03,
  Hyundai: 1.02,
  Changan: 0.9,
  MG: 1.0,
  Haval: 1.04,
};

const bodyFactor = {
  Sedan: 1,
  SUV: 1.18,
  Hatchback: 0.82,
  Crossover: 1.1,
  MPV: 1.03,
};

router.post("/estimate-price", async (req, res) => {
  const {
    brand = "Toyota",
    model = "",
    year = new Date().getFullYear(),
    mileage = 30000,
    city = "Lahore",
    bodyType = "Sedan",
    transmission = "Automatic",
    fuel = "Petrol",
    condition = "good",
    features = [],
  } = req.body || {};

  const numericYear = Number(year) || new Date().getFullYear();
  const numericMileage = Number(mileage) || 0;
  const marketMatches = await Listing.find({
    brand,
    ...(model ? { model: { $regex: model, $options: "i" } } : {}),
    status: { $ne: "disabled" },
  }).select("price year mileage city bodyType transmission fuel");

  const marketBase =
    marketMatches.length > 0
      ? marketMatches.reduce((sum, item) => sum + Number(item.price || 0), 0) / marketMatches.length
      : 4200000;

  const age = Math.max(0, new Date().getFullYear() - numericYear);
  const ageFactor = Math.max(0.52, 1 - age * 0.055);
  const mileageFactor = Math.max(0.55, 1 - numericMileage / 260000);
  const cityFactor = ["Lahore", "Karachi", "Islamabad", "Rawalpindi"].includes(city) ? 1.03 : 0.97;
  const transmissionFactor = transmission === "Automatic" ? 1.05 : 0.98;
  const fuelFactor = fuel === "Hybrid" ? 1.12 : fuel === "Electric" ? 1.18 : 1;
  const conditionFactor = { excellent: 1.1, good: 1, fair: 0.9, rough: 0.76 }[condition] || 1;
  const featureFactor = 1 + Math.min(Array.isArray(features) ? features.length : 0, 8) * 0.012;

  const estimate =
    marketBase *
    (brandFactor[brand] || 1) *
    (bodyFactor[bodyType] || 1) *
    ageFactor *
    mileageFactor *
    cityFactor *
    transmissionFactor *
    fuelFactor *
    conditionFactor *
    featureFactor;

  const rounded = Math.round(estimate / 50000) * 50000;
  const confidence = marketMatches.length >= 3 ? "high" : marketMatches.length > 0 ? "medium" : "estimated";

  res.json({
    estimate: {
      price: rounded,
      min: Math.round((rounded * 0.92) / 50000) * 50000,
      max: Math.round((rounded * 1.1) / 50000) * 50000,
      confidence,
      comparableCount: marketMatches.length,
      explanation: [
        `${brand} ${model || "vehicle"} market baseline`,
        `${numericYear} model year and ${numericMileage.toLocaleString()} km mileage`,
        `${city} demand, ${condition} condition, ${transmission} transmission`,
      ],
    },
  });
});

module.exports = router;
