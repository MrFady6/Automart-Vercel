const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

function createToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function createResetCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function isValidGmail(email) {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(String(email || "").trim());
}

router.post("/register", async (req, res) => {
  const { name, email, password, role = "buyer", city = "Lahore", phone = "" } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required." });
  }

  if (!isValidGmail(email)) {
    return res.status(400).json({ message: "Please enter a valid Gmail address." });
  }

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) {
    return res.status(400).json({ message: "Email already exists." });
  }

  const user = await User.create({ name, email, password, role, city, phone });
  return res.status(201).json({ token: createToken(user._id), user: user.toJSONSafe() });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() });

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  if (user.status === "blocked") {
    return res.status(403).json({ message: "Your account has been blocked by admin." });
  }

  return res.json({ token: createToken(user._id), user: user.toJSONSafe() });
});

router.post("/forgot-password", async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  if (!email) {
    return res.status(400).json({ message: "Email is required." });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.json({ message: "If an account exists for that email, a reset code has been generated." });
  }

  user.resetPasswordCode = createResetCode();
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  return res.json({
    message: "Reset code generated. Use it to set a new password.",
    resetCodePreview: user.resetPasswordCode,
    expiresAt: user.resetPasswordExpiresAt,
  });
});

router.post("/reset-password", async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  const code = String(req.body.code || "").trim();
  const password = String(req.body.password || "");

  if (!email || !code || !password) {
    return res.status(400).json({ message: "Email, reset code, and new password are required." });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters long." });
  }

  const user = await User.findOne({ email });
  if (!user || !user.resetPasswordCode || !user.resetPasswordExpiresAt) {
    return res.status(400).json({ message: "Reset request is invalid or expired." });
  }

  if (user.resetPasswordCode !== code || user.resetPasswordExpiresAt.getTime() < Date.now()) {
    return res.status(400).json({ message: "Reset code is invalid or expired." });
  }

  user.password = password;
  user.resetPasswordCode = "";
  user.resetPasswordExpiresAt = null;
  await user.save();

  return res.json({ message: "Password reset successful. You can now login with the new password." });
});

router.get("/me", protect, async (req, res) => {
  res.json({ user: req.user.toJSONSafe() });
});

router.patch("/profile", protect, async (req, res) => {
  const allowedFields = ["name", "phone", "city", "avatar"];
  for (const field of allowedFields) {
    if (field in req.body) {
      req.user[field] = req.body[field];
    }
  }

  await req.user.save();
  res.json({ user: req.user.toJSONSafe() });
});

module.exports = router;
