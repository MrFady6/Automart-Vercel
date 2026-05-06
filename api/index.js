const app = require("../server/src/app");
const { connectDB } = require("../server/src/config/db");

let dbReady = false;

module.exports = async (req, res) => {
  try {
    if (!dbReady) {
      const uri = process.env.MONGODB_URI || process.env.MONGODB_ATLAS_URI;
      if (!uri) {
        res.statusCode = 500;
        return res.json({ message: "Missing MONGODB_URI for API runtime." });
      }
      await connectDB(uri);
      dbReady = true;
    }

    return app(req, res);
  } catch (error) {
    res.statusCode = 500;
    return res.json({ message: error.message || "API bootstrap failed." });
  }
};
