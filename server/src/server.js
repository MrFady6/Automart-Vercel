require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const { connectDB } = require("./config/db");
const { seedDatabase } = require("./seed/seedDatabase");
const { registerSocket } = require("./socket");
const ChatThread = require("./models/ChatThread");

const PORT = process.env.PORT || 5000;
const DB_URI = process.env.MONGODB_URI || process.env.MONGODB_ATLAS_URI;

async function startServer() {
  if (!DB_URI) {
    throw new Error("Missing MongoDB connection string. Set MONGODB_URI (or MONGODB_ATLAS_URI) in environment.");
  }
  await connectDB(DB_URI);
  await ChatThread.syncIndexes();
  await seedDatabase();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: String(process.env.CLIENT_URL || "http://localhost:5173,http://localhost:5174")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
      credentials: true,
    },
  });

  registerSocket(io);

  server.listen(PORT, () => {
    console.log(`AutoMart API running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
