require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const { connectDB } = require("./config/db");
const { seedDatabase } = require("./seed/seedDatabase");
const { registerSocket } = require("./socket");
const ChatThread = require("./models/ChatThread");

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB(process.env.MONGODB_URI);
  await ChatThread.syncIndexes();
  await seedDatabase();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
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
