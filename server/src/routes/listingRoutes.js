const express = require("express");
const Listing = require("../models/Listing");
const User = require("../models/User");
const ChatThread = require("../models/ChatThread");
const Message = require("../models/Message");
const { protect, allowRoles } = require("../middleware/auth");

const router = express.Router();

function buildListingQuery(query) {
  const filter = {};
  if (query.brand) filter.brand = query.brand;
  if (query.city) filter.city = query.city;
  if (query.bodyType) filter.bodyType = query.bodyType;
  if (query.fuel) filter.fuel = query.fuel;
  if (query.transmission) filter.transmission = query.transmission;
  if (query.status) filter.status = query.status;
  if (query.onlyVerified === "true") filter.verified = true;
  if (query.seller) filter.seller = query.seller;

  if (query.minPrice || query.maxPrice) {
    filter.price = {};
    if (query.minPrice) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
  }

  if (query.minYear || query.maxYear) {
    filter.year = {};
    if (query.minYear) filter.year.$gte = Number(query.minYear);
    if (query.maxYear) filter.year.$lte = Number(query.maxYear);
  }

  if (query.maxMileage) {
    filter.mileage = { $lte: Number(query.maxMileage) };
  }

  return filter;
}

function getSort(sort) {
  switch (sort) {
    case "priceAsc":
      return { price: 1 };
    case "priceDesc":
      return { price: -1 };
    case "yearDesc":
      return { year: -1 };
    case "mileageAsc":
      return { mileage: 1 };
    case "popular":
      return { views: -1 };
    default:
      return { createdAt: -1 };
  }
}

function maskSensitive(value) {
  const raw = String(value || "");
  if (raw.length <= 6) return "******";
  return `${raw.slice(0, 3)}*****${raw.slice(-3)}`;
}

async function formatListing(listing, viewer) {
  const populated = await listing.populate("seller", "name email phone city");
  const isPrivileged =
    viewer &&
    (viewer.role === "admin" || String(viewer._id) === String(populated.seller?._id));

  return {
    id: populated._id,
    title: populated.title,
    brand: populated.brand,
    model: populated.model,
    variant: populated.variant,
    year: populated.year,
    price: populated.price,
    city: populated.city,
    registeredIn: populated.registeredIn,
    mileage: populated.mileage,
    fuel: populated.fuel,
    transmission: populated.transmission,
    engine: populated.engine,
    color: populated.color,
    bodyType: populated.bodyType,
    description: populated.description,
    features: populated.features,
    images: populated.images,
    videoUrl: populated.videoUrl,
    sourceName: populated.sourceName,
    sourceUrl: populated.sourceUrl,
    engineNo: isPrivileged ? populated.engineNo : maskSensitive(populated.engineNo),
    chassisNo: isPrivileged ? populated.chassisNo : maskSensitive(populated.chassisNo),
    verificationDocs: isPrivileged
      ? populated.verificationDocs || {}
      : {
          cnicImage: "",
          numberPlateImage: "",
          vehicleBookImage: "",
        },
    verified: populated.verified,
    suspicious: populated.suspicious,
    status: populated.status,
    seller: populated.seller
      ? {
          id: populated.seller._id,
          name: populated.seller.name,
          email: populated.seller.email,
          phone: populated.seller.phone,
          city: populated.seller.city,
        }
      : null,
    views: populated.views,
    createdAt: populated.createdAt,
    updatedAt: populated.updatedAt,
  };
}

router.get("/", async (req, res) => {
  const query = buildListingQuery(req.query);
  if (!req.query.includeDisabled) {
    query.status = query.status || { $ne: "disabled" };
  }

  if (req.query.q) {
    query.$or = [
      { title: { $regex: req.query.q, $options: "i" } },
      { brand: { $regex: req.query.q, $options: "i" } },
      { model: { $regex: req.query.q, $options: "i" } },
      { variant: { $regex: req.query.q, $options: "i" } },
      { city: { $regex: req.query.q, $options: "i" } },
    ];
  }

  const listings = await Listing.find(query).sort(getSort(req.query.sort));
  const data = await Promise.all(listings.map((listing) => formatListing(listing, req.user)));
  res.json({ listings: data });
});

router.get("/seller/mine", protect, allowRoles("seller", "admin"), async (req, res) => {
  const filter = req.user.role === "admin" && req.query.seller ? { seller: req.query.seller } : { seller: req.user._id };
  const listings = await Listing.find(filter).sort({ createdAt: -1 });
  const data = await Promise.all(listings.map((listing) => formatListing(listing, req.user)));
  res.json({ listings: data });
});

router.get("/meta/owners", protect, allowRoles("admin"), async (req, res) => {
  const sellers = await User.find({ role: "seller" }).select("name email city");
  res.json({
    sellers: sellers.map((seller) => ({
      id: seller._id,
      name: seller.name,
      email: seller.email,
      city: seller.city,
    })),
  });
});

router.get("/:id", async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).json({ message: "Listing not found." });
  }

  listing.views += 1;
  await listing.save();

  const data = await formatListing(listing, req.user);
  return res.json({ listing: data });
});

router.post("/", protect, allowRoles("seller", "admin"), async (req, res) => {
  const payload = { ...req.body };
  const docs = payload.verificationDocs || {};
  if (
    req.user.role === "seller" &&
    (!docs.cnicImage || !docs.numberPlateImage || !docs.vehicleBookImage)
  ) {
    return res.status(400).json({
      message: "Seller verification requires CNIC, number plate, and vehicle copy images.",
    });
  }

  payload.seller = req.user._id;
  payload.title = payload.title || `${payload.year} ${payload.brand} ${payload.model} ${payload.variant || ""}`.trim();
  payload.images = Array.isArray(payload.images) ? payload.images : [];
  payload.features = Array.isArray(payload.features) ? payload.features : [];
  payload.status = req.user.role === "admin" ? payload.status || "active" : payload.status || "pending";

  const listing = await Listing.create(payload);
  res.status(201).json({ listing: await formatListing(listing, req.user) });
});

router.patch("/:id", protect, async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).json({ message: "Listing not found." });
  }

  const isOwner = String(listing.seller) === String(req.user._id);
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ message: "Not authorized to update this listing." });
  }

  const editableFields = [
    "title",
    "brand",
    "model",
    "variant",
    "year",
    "price",
    "city",
    "registeredIn",
    "mileage",
    "fuel",
    "transmission",
    "engine",
    "color",
    "bodyType",
    "description",
    "features",
    "images",
    "videoUrl",
    "sourceName",
    "sourceUrl",
    "engineNo",
    "chassisNo",
    "verificationDocs",
    "status",
    "verified",
    "suspicious",
  ];

  for (const field of editableFields) {
    if (field in req.body) {
      if (!isAdmin && ["verified", "suspicious"].includes(field)) continue;
      if (!isAdmin && field === "status" && req.body.status === "disabled") continue;
      listing[field] = req.body[field];
    }
  }

  if (!isAdmin && listing.status === "active" && req.user.role === "seller") {
    listing.status = "pending";
  }

  await listing.save();
  res.json({ listing: await formatListing(listing, req.user) });
});

router.delete("/:id", protect, async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).json({ message: "Listing not found." });
  }

  const isOwner = String(listing.seller) === String(req.user._id);
  if (!isOwner && req.user.role !== "admin") {
    return res.status(403).json({ message: "Not authorized to delete this listing." });
  }

  const threads = await ChatThread.find({ listing: listing._id }).select("_id");
  const threadIds = threads.map((thread) => thread._id);
  await Message.deleteMany({ thread: { $in: threadIds } });
  await ChatThread.deleteMany({ listing: listing._id });
  await listing.deleteOne();
  res.json({ message: "Listing deleted successfully." });
});

router.post("/:id/verify", protect, async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).json({ message: "Listing not found." });
  }

  const { engineNo, chassisNo } = req.body;
  const matched =
    String(engineNo || "").trim() === String(listing.engineNo).trim() &&
    String(chassisNo || "").trim() === String(listing.chassisNo).trim();

  if (!matched) {
    return res.status(400).json({ message: "Verification failed. Engine/chassis numbers do not match." });
  }

  listing.verified = true;
  await listing.save();
  res.json({ listing: await formatListing(listing, req.user) });
});

module.exports = router;
