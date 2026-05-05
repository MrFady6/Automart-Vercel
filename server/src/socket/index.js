const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ChatThread = require("../models/ChatThread");
const Message = require("../models/Message");

function registerSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Unauthorized"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error("Unauthorized"));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("thread:join", async (threadId) => {
      const thread = await ChatThread.findById(threadId);
      if (!thread) {
        return;
      }

      const userId = String(socket.user._id);
      const canJoin = [String(thread.buyer), String(thread.seller)].includes(userId);
      if (!canJoin) {
        return;
      }

      socket.join(`thread:${threadId}`);
    });

    socket.on("message:send", async ({ threadId, text }) => {
      if (!text || !String(text).trim()) {
        return;
      }

      const thread = await ChatThread.findById(threadId);
      if (!thread) {
        return;
      }

      const userId = String(socket.user._id);
      const canSend = [String(thread.buyer), String(thread.seller)].includes(userId);
      if (!canSend) {
        return;
      }

      const message = await Message.create({
        thread: thread._id,
        sender: socket.user._id,
        text: String(text).trim(),
      });

      thread.lastMessageAt = message.createdAt;
      await thread.save();

      const populated = await message.populate("sender", "name email role");
      io.to(`thread:${threadId}`).emit("message:new", {
        id: populated._id,
        thread: populated.thread,
        text: populated.text,
        createdAt: populated.createdAt,
        sender: {
          id: populated.sender._id,
          name: populated.sender.name,
          email: populated.sender.email,
          role: populated.sender.role,
        },
      });
    });
  });
}

module.exports = { registerSocket };
