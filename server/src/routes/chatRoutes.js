const express = require("express");
const ChatThread = require("../models/ChatThread");
const Listing = require("../models/Listing");
const Message = require("../models/Message");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

function otherParticipant(thread, currentUserId) {
  const buyerId = String(thread.buyer?._id || thread.buyer || "");
  const sellerId = String(thread.seller?._id || thread.seller || "");
  return buyerId === currentUserId ? thread.seller : thread.buyer;
}

function serializeThread(thread, currentUserId) {
  const otherUser = otherParticipant(thread, currentUserId);

  return {
    id: thread._id,
    kind: thread.kind || "listing",
    listing: thread.listing
      ? {
          id: thread.listing._id,
          title: thread.listing.title,
          price: thread.listing.price,
          images: thread.listing.images,
          city: thread.listing.city,
        }
      : null,
    buyer: thread.buyer
      ? {
          id: thread.buyer._id,
          name: thread.buyer.name,
          email: thread.buyer.email,
          role: thread.buyer.role,
        }
      : null,
    seller: thread.seller
      ? {
          id: thread.seller._id,
          name: thread.seller.name,
          email: thread.seller.email,
          role: thread.seller.role,
        }
      : null,
    otherUser: otherUser
      ? {
          id: otherUser._id,
          name: otherUser.name,
          email: otherUser.email,
          role: otherUser.role,
          avatar: otherUser.avatar || "",
        }
      : null,
    lastMessageAt: thread.lastMessageAt,
    createdAt: thread.createdAt,
  };
}

router.get("/users", protect, async (req, res) => {
  const roleFilter = req.query.role ? { role: req.query.role } : { role: { $ne: "admin" } };
  const users = await User.find({
    _id: { $ne: req.user._id },
    status: "active",
    ...roleFilter,
  }).select("name email role city");

  res.json({
    users: users.map((user) => ({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      city: user.city,
    })),
  });
});

router.get("/threads", protect, async (req, res) => {
  const filter = { $or: [{ buyer: req.user._id }, { seller: req.user._id }] };
  const threads = await ChatThread.find(filter)
    .populate("listing", "title price images city")
    .populate("buyer", "name email role avatar")
    .populate("seller", "name email role avatar")
    .sort({ lastMessageAt: -1 });

  res.json({ threads: threads.map((thread) => serializeThread(thread, String(req.user._id))) });
});

router.post("/threads", protect, async (req, res) => {
  const listing = await Listing.findById(req.body.listingId).populate("seller");
  if (!listing) {
    return res.status(404).json({ message: "Listing not found." });
  }

  if (String(listing.seller._id) === String(req.user._id)) {
    return res.status(400).json({ message: "You cannot start a chat on your own listing." });
  }

  let thread = await ChatThread.findOne({
    listing: listing._id,
    buyer: req.user._id,
    seller: listing.seller._id,
  })
    .populate("listing", "title price images city")
    .populate("buyer", "name email role avatar")
    .populate("seller", "name email role avatar");

  if (!thread) {
    try {
      thread = await ChatThread.create({
        listing: listing._id,
        buyer: req.user._id,
        seller: listing.seller._id,
        kind: "listing",
        lastMessageAt: new Date(),
      });
      thread = await ChatThread.findById(thread._id)
        .populate("listing", "title price images city")
        .populate("buyer", "name email role avatar")
        .populate("seller", "name email role avatar");
    } catch (error) {
      if (error?.code !== 11000) throw error;
      thread = await ChatThread.findOne({
        listing: listing._id,
        buyer: req.user._id,
        seller: listing.seller._id,
        kind: "listing",
      })
        .populate("listing", "title price images city")
        .populate("buyer", "name email role avatar")
        .populate("seller", "name email role avatar");
    }
  }

  res.status(201).json({ thread: serializeThread(thread, String(req.user._id)) });
});

router.post("/threads/direct", protect, async (req, res) => {
  const recipient = await User.findById(req.body.recipientId);
  if (!recipient || recipient.status !== "active") {
    return res.status(404).json({ message: "Recipient not found." });
  }

  if (recipient.role === "admin" || req.user.role === "admin") {
    return res.status(400).json({ message: "Admin direct chat is not supported." });
  }

  if (String(recipient._id) === String(req.user._id)) {
    return res.status(400).json({ message: "You cannot start a chat with yourself." });
  }

  const [buyerId, sellerId] = [String(req.user._id), String(recipient._id)].sort();
  let thread = await ChatThread.findOne({
    listing: null,
    buyer: buyerId,
    seller: sellerId,
    kind: "direct",
  })
    .populate("listing", "title price images city")
    .populate("buyer", "name email role avatar")
    .populate("seller", "name email role avatar");

  if (!thread) {
    try {
      thread = await ChatThread.create({
        listing: null,
        buyer: buyerId,
        seller: sellerId,
        kind: "direct",
        lastMessageAt: new Date(),
      });
      thread = await ChatThread.findById(thread._id)
        .populate("listing", "title price images city")
        .populate("buyer", "name email role avatar")
        .populate("seller", "name email role avatar");
    } catch (error) {
      if (error?.code !== 11000) throw error;
      thread = await ChatThread.findOne({
        listing: null,
        buyer: buyerId,
        seller: sellerId,
        kind: "direct",
      })
        .populate("listing", "title price images city")
        .populate("buyer", "name email role avatar")
        .populate("seller", "name email role avatar");
    }
  }

  res.status(201).json({ thread: serializeThread(thread, String(req.user._id)) });
});

router.get("/threads/:threadId/messages", protect, async (req, res) => {
  const thread = await ChatThread.findById(req.params.threadId);
  if (!thread) {
    return res.status(404).json({ message: "Chat thread not found." });
  }

  const userId = String(req.user._id);
  const allowed = [String(thread.buyer), String(thread.seller)].includes(userId);
  if (!allowed) {
    return res.status(403).json({ message: "Not authorized for this thread." });
  }

  const messages = await Message.find({ thread: thread._id })
    .populate("sender", "name email role")
    .sort({ createdAt: 1 });

  res.json({
    messages: messages.map((message) => ({
      id: message._id,
      thread: message.thread,
      text: message.text,
      createdAt: message.createdAt,
      sender: {
        id: message.sender._id,
        name: message.sender.name,
        email: message.sender.email,
        role: message.sender.role,
      },
      seen: Array.isArray(message.seenBy) && message.seenBy.some((id) => String(id) === String(req.user._id)),
    })),
  });
});

router.post("/threads/:threadId/messages", protect, async (req, res) => {
  const thread = await ChatThread.findById(req.params.threadId);
  if (!thread) {
    return res.status(404).json({ message: "Chat thread not found." });
  }

  const userId = String(req.user._id);
  const allowed = [String(thread.buyer), String(thread.seller)].includes(userId);
  if (!allowed) {
    return res.status(403).json({ message: "Not authorized for this thread." });
  }

  const text = String(req.body?.text || "").trim();
  if (!text) {
    return res.status(400).json({ message: "Message text is required." });
  }

  const message = await Message.create({
    thread: thread._id,
    sender: req.user._id,
    text,
    seenBy: [req.user._id],
  });
  thread.lastMessageAt = message.createdAt;
  await thread.save();
  const populated = await message.populate("sender", "name email role");

  res.status(201).json({
    message: {
      id: populated._id,
      thread: populated.thread,
      text: populated.text,
      createdAt: populated.createdAt,
      seen: false,
      sender: {
        id: populated.sender._id,
        name: populated.sender.name,
        email: populated.sender.email,
        role: populated.sender.role,
      },
    },
  });
});

router.post("/threads/:threadId/seen", protect, async (req, res) => {
  const thread = await ChatThread.findById(req.params.threadId);
  if (!thread) {
    return res.status(404).json({ message: "Chat thread not found." });
  }

  const userId = String(req.user._id);
  const allowed = [String(thread.buyer), String(thread.seller)].includes(userId);
  if (!allowed) {
    return res.status(403).json({ message: "Not authorized for this thread." });
  }

  await Message.updateMany(
    { thread: thread._id, sender: { $ne: req.user._id }, seenBy: { $ne: req.user._id } },
    { $addToSet: { seenBy: req.user._id } }
  );

  res.json({ message: "Thread marked as seen." });
});

module.exports = router;
