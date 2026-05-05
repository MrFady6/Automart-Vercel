const express = require("express");
const path = require("path");
const { protect, allowRoles } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

const router = express.Router();

router.post("/", protect, allowRoles("seller", "admin"), upload.array("images", 6), async (req, res) => {
  const files = req.files || [];
  const urls = files.map((file) => `/uploads/${path.basename(file.path)}`);
  res.status(201).json({ urls });
});

module.exports = router;
