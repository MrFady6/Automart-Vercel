const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Listing = require("../models/Listing");
const ChatThread = require("../models/ChatThread");
const Message = require("../models/Message");
const { protect, allowRoles } = require("../middleware/auth");

const router = express.Router();

router.use(protect, allowRoles("admin"));

router.get("/overview", async (req, res) => {
  const [users, listings, chats] = await Promise.all([
    User.countDocuments(),
    Listing.countDocuments(),
    ChatThread.countDocuments(),
  ]);

  const [activeListings, verifiedListings, suspiciousListings, blockedUsers, roleStats, cityStats, brandStats, monthlyListings] = await Promise.all([
    Listing.countDocuments({ status: "active" }),
    Listing.countDocuments({ verified: true }),
    Listing.countDocuments({ suspicious: true }),
    User.countDocuments({ status: "blocked" }),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Listing.aggregate([{ $group: { _id: "$city", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    Listing.aggregate([{ $group: { _id: "$brand", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    Listing.aggregate([
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      { $limit: 12 },
    ]),
  ]);

  res.json({
    overview: {
      users,
      listings,
      chats,
      activeListings,
      verifiedListings,
      suspiciousListings,
      blockedUsers,
      roleStats: roleStats.map((item) => ({ label: item._id || "unknown", value: item.count })),
      cityStats: cityStats.map((item) => ({ label: item._id || "Unknown", value: item.count })),
      brandStats: brandStats.map((item) => ({ label: item._id || "Unknown", value: item.count })),
      monthlyListings: monthlyListings.map((item) => ({
        label: `${item._id.month}/${String(item._id.year).slice(-2)}`,
        value: item.count,
      })),
    },
  });
});

router.get("/database", async (req, res) => {
  const db = mongoose.connection.db;
  const [stats, collections] = await Promise.all([
    db.stats(),
    db.listCollections().toArray(),
  ]);

  const collectionNames = collections.map((collection) => collection.name).sort();
  const modelStats = await Promise.all(
    [
      ["users", User],
      ["listings", Listing],
      ["chatThreads", ChatThread],
      ["messages", Message],
    ].map(async ([name, model]) => ({
      name,
      count: await model.countDocuments(),
    }))
  );

  res.json({
    database: {
      name: stats.db,
      collections: stats.collections,
      documents: stats.objects,
      dataSize: stats.dataSize,
      storageSize: stats.storageSize,
      indexes: stats.indexes,
      indexSize: stats.indexSize,
      collectionNames,
      modelStats,
    },
  });
});

router.post("/database/query", async (req, res) => {
  const { collection = "listings", filters = {}, limit = 20, sort = "createdAt" } = req.body || {};
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);

  const collectionMap = {
    users: User,
    listings: Listing,
    chatThreads: ChatThread,
    messages: Message,
  };

  const Model = collectionMap[collection];
  if (!Model) {
    return res.status(400).json({ message: "Invalid collection selected." });
  }

  const query = {};
  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    query[key] = typeof value === "string" ? { $regex: value, $options: "i" } : value;
  });

  const docs = await Model.find(query).sort(sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 }).limit(safeLimit).lean();
  const total = await Model.countDocuments(query);

  res.json({
    result: {
      collection,
      total,
      limit: safeLimit,
      filters,
      rows: docs,
    },
  });
});

router.get("/chat/threads", async (req, res) => {
  const threads = await ChatThread.find()
    .populate("listing", "title city")
    .populate("buyer", "name email city status")
    .populate("seller", "name email city status")
    .sort({ lastMessageAt: -1 });

  const threadIds = threads.map((thread) => thread._id);
  const messageCounts = await Message.aggregate([
    { $match: { thread: { $in: threadIds } } },
    { $group: { _id: "$thread", count: { $sum: 1 } } },
  ]);

  const countMap = new Map(messageCounts.map((item) => [String(item._id), item.count]));

  res.json({
    threads: threads.map((thread) => ({
      id: thread._id,
      kind: thread.kind,
      reviewStatus: thread.reviewStatus,
      adminNote: thread.adminNote,
      lastMessageAt: thread.lastMessageAt,
      createdAt: thread.createdAt,
      messageCount: countMap.get(String(thread._id)) || 0,
      listing: thread.listing
        ? {
            id: thread.listing._id,
            title: thread.listing.title,
            city: thread.listing.city,
          }
        : null,
      buyer: thread.buyer
        ? {
            id: thread.buyer._id,
            name: thread.buyer.name,
            email: thread.buyer.email,
            city: thread.buyer.city,
            status: thread.buyer.status,
          }
        : null,
      seller: thread.seller
        ? {
            id: thread.seller._id,
            name: thread.seller.name,
            email: thread.seller.email,
            city: thread.seller.city,
            status: thread.seller.status,
          }
        : null,
    })),
  });
});

router.get("/chat/threads/:id/messages", async (req, res) => {
  const thread = await ChatThread.findById(req.params.id);
  if (!thread) {
    return res.status(404).json({ message: "Chat thread not found." });
  }

  const messages = await Message.find({ thread: thread._id })
    .populate("sender", "name email role status")
    .sort({ createdAt: 1 });

  res.json({
    thread: {
      id: thread._id,
      reviewStatus: thread.reviewStatus,
      adminNote: thread.adminNote,
    },
    messages: messages.map((message) => ({
      id: message._id,
      text: message.text,
      createdAt: message.createdAt,
      sender: message.sender
        ? {
            id: message.sender._id,
            name: message.sender.name,
            email: message.sender.email,
            role: message.sender.role,
            status: message.sender.status,
          }
        : null,
    })),
  });
});

router.patch("/chat/threads/:id/review", async (req, res) => {
  const thread = await ChatThread.findById(req.params.id);
  if (!thread) {
    return res.status(404).json({ message: "Chat thread not found." });
  }

  const { reviewStatus, adminNote = "" } = req.body || {};
  if (reviewStatus && ["open", "reviewed", "flagged"].includes(reviewStatus)) {
    thread.reviewStatus = reviewStatus;
  }
  thread.adminNote = String(adminNote || "").trim();
  await thread.save();

  res.json({
    thread: {
      id: thread._id,
      reviewStatus: thread.reviewStatus,
      adminNote: thread.adminNote,
    },
  });
});

router.get("/users", async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({
    users: users.map((user) => user.toJSONSafe()),
  });
});

router.post("/users", async (req, res) => {
  const { name, email, password, role, city = "Lahore", phone = "" } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: "Name, email, password, and role are required." });
  }

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) {
    return res.status(400).json({ message: "Email already exists." });
  }

  const user = await User.create({
    name,
    email: String(email).toLowerCase(),
    password,
    role,
    city,
    phone,
  });

  res.status(201).json({ user: user.toJSONSafe() });
});

router.patch("/users/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  const editableFields = ["name", "email", "role", "city", "phone", "status"];
  editableFields.forEach((field) => {
    if (field in req.body) {
      user[field] = field === "email" ? String(req.body[field]).toLowerCase() : req.body[field];
    }
  });

  if (req.body.password) {
    user.password = req.body.password;
  }

  await user.save();
  res.json({ user: user.toJSONSafe() });
});

router.patch("/users/:id/status", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  user.status = req.body.status === "blocked" ? "blocked" : "active";
  await user.save();
  res.json({ user: user.toJSONSafe() });
});

router.get("/listings", async (req, res) => {
  const listings = await Listing.find()
    .populate("seller", "name email")
    .sort({ createdAt: -1 });

  res.json({
    listings: listings.map((listing) => ({
      id: listing._id,
      title: listing.title,
      brand: listing.brand,
      model: listing.model,
      year: listing.year,
      price: listing.price,
      city: listing.city,
      verified: listing.verified,
      suspicious: listing.suspicious,
      status: listing.status,
      createdAt: listing.createdAt,
      seller: listing.seller
        ? {
            id: listing.seller._id,
            name: listing.seller.name,
            email: listing.seller.email,
          }
        : null,
    })),
  });
});

router.patch("/listings/:id/moderate", async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return res.status(404).json({ message: "Listing not found." });
  }

  const { verified, suspicious, status } = req.body;
  if (typeof verified === "boolean") listing.verified = verified;
  if (typeof suspicious === "boolean") listing.suspicious = suspicious;
  if (status) listing.status = status;

  await listing.save();
  res.json({ message: "Listing updated successfully." });
});

module.exports = router;
