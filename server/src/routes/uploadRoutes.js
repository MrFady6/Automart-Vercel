const express = require("express");
const { protect, allowRoles } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

const router = express.Router();

router.post("/", protect, allowRoles("seller", "admin"), upload.array("images", 6), async (req, res) => {
  const files = req.files || [];
  const urls = files.map((file) => `data:${file.mimetype};base64,${file.buffer.toString("base64")}`);
  res.status(201).json({ urls });
});

module.exports = router;
