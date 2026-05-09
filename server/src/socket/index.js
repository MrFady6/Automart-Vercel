const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ChatThread = require("../models/ChatThread");
const Message = require("../models/Message");

function registerSocket(io) {
  const onlineUsers = new Map();

  const emitPresence = () => {
    io.emit("presence:update", { userIds: Array.from(onlineUsers.keys()) });
  };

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
    const userId = String(socket.user._id);
    socket.join(`user:${userId}`);
    onlineUsers.set(userId, (onlineUsers.get(userId) || 0) + 1);
    emitPresence();

    socket.on("presence:get", () => {
      socket.emit("presence:update", { userIds: Array.from(onlineUsers.keys()) });
    });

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
        seenBy: [socket.user._id],
      });

      thread.lastMessageAt = message.createdAt;
      await thread.save();

      const populated = await message.populate("sender", "name email role");
      io.to(`thread:${threadId}`).emit("message:new", {
        id: populated._id,
        thread: populated.thread,
        text: populated.text,
        createdAt: populated.createdAt,
        seen: false,
        sender: {
          id: populated.sender._id,
          name: populated.sender.name,
          email: populated.sender.email,
          role: populated.sender.role,
        },
      });
    });

    socket.on("thread:typing", async ({ threadId, isTyping }) => {
      const thread = await ChatThread.findById(threadId);
      if (!thread) return;
      const allowed = [String(thread.buyer), String(thread.seller)].includes(userId);
      if (!allowed) return;
      socket.to(`thread:${threadId}`).emit("thread:typing", { threadId, userId, isTyping: Boolean(isTyping) });
    });

    socket.on("thread:seen", async ({ threadId }) => {
      const thread = await ChatThread.findById(threadId);
      if (!thread) return;
      const allowed = [String(thread.buyer), String(thread.seller)].includes(userId);
      if (!allowed) return;
      await Message.updateMany(
        { thread: thread._id, sender: { $ne: socket.user._id }, seenBy: { $ne: socket.user._id } },
        { $addToSet: { seenBy: socket.user._id } }
      );
      io.to(`thread:${threadId}`).emit("thread:seen", { threadId, seenBy: userId, seenAt: new Date().toISOString() });
    });

    socket.on("disconnect", () => {
      const current = onlineUsers.get(userId) || 0;
      if (current <= 1) {
        onlineUsers.delete(userId);
      } else {
        onlineUsers.set(userId, current - 1);
      }
      emitPresence();
    });
  });
}

module.exports = { registerSocket };
