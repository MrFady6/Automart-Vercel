const mongoose = require("mongoose");

const chatThreadSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", default: null },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["listing", "direct"], default: "listing" },
    reviewStatus: { type: String, enum: ["open", "reviewed", "flagged"], default: "open" },
    adminNote: { type: String, default: "", trim: true },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

chatThreadSchema.index(
  { listing: 1, buyer: 1, seller: 1 },
  { unique: true, partialFilterExpression: { kind: "listing" } }
);

chatThreadSchema.index(
  { buyer: 1, seller: 1, kind: 1 },
  { unique: true, partialFilterExpression: { kind: "direct" } }
);

module.exports = mongoose.model("ChatThread", chatThreadSchema);
