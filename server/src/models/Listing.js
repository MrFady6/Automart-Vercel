const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    variant: { type: String, default: "", trim: true },
    year: { type: Number, required: true },
    price: { type: Number, required: true },
    city: { type: String, required: true, trim: true },
    registeredIn: { type: String, required: true, trim: true },
    mileage: { type: Number, required: true },
    fuel: { type: String, required: true, trim: true },
    transmission: { type: String, required: true, trim: true },
    engine: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    bodyType: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    features: [{ type: String, trim: true }],
    images: [{ type: String, trim: true }],
    videoUrl: { type: String, default: "", trim: true },
    sourceName: { type: String, default: "", trim: true },
    sourceUrl: { type: String, default: "", trim: true },
    engineNo: { type: String, required: true, trim: true },
    chassisNo: { type: String, required: true, trim: true },
    verificationDocs: {
      cnicImage: { type: String, default: "", trim: true },
      numberPlateImage: { type: String, default: "", trim: true },
      vehicleBookImage: { type: String, default: "", trim: true },
    },
    verified: { type: Boolean, default: false },
    suspicious: { type: Boolean, default: false },
    status: { type: String, enum: ["pending", "active", "sold", "disabled"], default: "pending" },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Listing", listingSchema);
