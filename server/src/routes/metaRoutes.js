const express = require("express");
const { BRANDS, CITIES, CITY_COORDINATES } = require("../config/constants");
const User = require("../models/User");
const Listing = require("../models/Listing");
const Message = require("../models/Message");
const SiteMetric = require("../models/SiteMetric");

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

router.get("/stats", async (req, res) => {
  const [totalUsers, totalListings, totalMessages, visitorsMetric, buyers, sellers, admins] = await Promise.all([
    User.countDocuments(),
    Listing.countDocuments({ status: { $ne: "disabled" } }),
    Message.countDocuments(),
    SiteMetric.findOne({ key: "visitors" }),
    User.countDocuments({ role: "buyer" }),
    User.countDocuments({ role: "seller" }),
    User.countDocuments({ role: "admin" }),
  ]);

  res.json({
    visitors: visitorsMetric?.value || 0,
    users: totalUsers,
    buyers,
    sellers,
    admins,
    listings: totalListings,
    messages: totalMessages,
  });
});

router.post("/visit", async (req, res) => {
  const metric = await SiteMetric.findOneAndUpdate(
    { key: "visitors" },
    { $inc: { value: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ visitors: metric.value });
});

module.exports = router;
