require("dotenv").config();
const { connectDB } = require("../config/db");
const User = require("../models/User");
const Listing = require("../models/Listing");
const ChatThread = require("../models/ChatThread");
const Message = require("../models/Message");
const SiteMetric = require("../models/SiteMetric");
const { seedDatabase } = require("./seedDatabase");

async function reset() {
  await connectDB(process.env.MONGODB_URI);
  await Promise.all([
    Message.deleteMany({}),
    ChatThread.deleteMany({}),
    Listing.deleteMany({}),
    User.deleteMany({}),
    SiteMetric.deleteMany({}),
  ]);
  await seedDatabase();
  console.log("Database reset and reseeded successfully.");
  process.exit(0);
}

reset().catch((error) => {
  console.error(error);
  process.exit(1);
});
