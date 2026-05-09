import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { chatApi } from "../api/services";
import { useSocket } from "../hooks/useSocket";

export default function ChatPanel({ listingId, user, isOwnerView = false }) {
  const socket = useSocket(Boolean(user));
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [typingUserId, setTypingUserId] = useState("");

  useEffect(() => {
    if (!user || user.role === "admin") {
      setLoading(false);
      return;
    }

    let mounted = true;

    async function loadThread() {
      try {
        let currentThread = null;

        if (!isOwnerView) {
          const { data } = await chatApi.createThread(listingId);
          currentThread = data.thread;
        } else {
          const { data } = await chatApi.threads();
          currentThread = data.threads.find((item) => item.listing?.id === listingId) || null;
        }

        if (!mounted) return;

        setThread(currentThread);
        if (currentThread) {
          const messageResponse = await chatApi.messages(currentThread.id);
          if (!mounted) return;
          setMessages(messageResponse.data.messages);
        }
      } catch (error) {
        if (!isOwnerView) {
          toast.error(error.response?.data?.message || "Chat is not available for this listing.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadThread();
    return () => {
      mounted = false;
    };
  }, [listingId, user, isOwnerView]);

  useEffect(() => {
    if (!socket || !thread || !user?.id) return undefined;

    socket.emit("thread:join", thread.id);
    socket.emit("presence:get");
    const handleMessage = (message) => {
      if (message.thread !== thread.id) return;
      setMessages((current) => [...current, message]);
      if (message.sender?.id !== user.id) {
        socket.emit("thread:seen", { threadId: thread.id });
      }
    };
    const handlePresence = (payload) => setOnlineUserIds(payload.userIds || []);
    const handleTyping = ({ threadId, userId, isTyping }) => {
      if (threadId !== thread.id || userId === user.id) return;
      setTypingUserId(isTyping ? userId : "");
    };
    const handleSeen = ({ threadId }) => {
      if (threadId !== thread.id) return;
      setMessages((current) =>
        current.map((item) => (item.sender?.id === user.id ? { ...item, seen: true } : item))
      );
    };

    socket.on("message:new", handleMessage);
    socket.on("presence:update", handlePresence);
    socket.on("thread:typing", handleTyping);
    socket.on("thread:seen", handleSeen);
    socket.emit("thread:seen", { threadId: thread.id });
    return () => {
      socket.off("message:new", handleMessage);
      socket.off("presence:update", handlePresence);
      socket.off("thread:typing", handleTyping);
      socket.off("thread:seen", handleSeen);
    };
  }, [socket, thread, user?.id]);

  if (!user) {
    return <p className="muted">Login as buyer or seller to start real-time chat.</p>;
  }

  if (user.role === "admin") {
    return <p className="muted">Admin account can monitor listings but cannot participate in direct chats.</p>;
  }

  if (loading) {
    return <p className="muted">Loading chat...</p>;
  }

  if (!thread) {
    return <p className="muted">No chat started yet for this listing.</p>;
  }

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim() || !socket) return;
    socket.emit("message:send", { threadId: thread.id, text });
    socket.emit("thread:typing", { threadId: thread.id, isTyping: false });
    setText("");
  };

  const updateText = (value) => {
    setText(value);
    if (!socket || !thread) return;
    socket.emit("thread:typing", { threadId: thread.id, isTyping: Boolean(value.trim()) });
  };

  const otherUser = thread.otherUser || (user.id === thread.buyer?.id ? thread.seller : thread.buyer);
  const isOtherOnline = otherUser?.id && onlineUserIds.includes(otherUser.id);

  return (
    <div className="chat">
      {otherUser ? (
        <div className="chat-status">
          <span className={`presence-dot ${isOtherOnline ? "presence-dot--online" : ""}`} />
          <span>{otherUser.name} is {isOtherOnline ? "active now" : "offline"}</span>
        </div>
      ) : null}

      <div className="chat__thread">
        {messages.length === 0 ? (
          <p className="muted small">Start the conversation and ask about inspection, docs, or availability.</p>
        ) : (
          messages.map((message) => {
            const mine = message.sender?.id === user.id;
            return (
              <div key={message.id} className={`bubble ${mine ? "bubble--me" : ""}`}>
                <div>{message.text}</div>
                <div className="bubble__meta">
                  {mine ? "You" : message.sender?.name} | {new Date(message.createdAt).toLocaleString()}
                  {mine ? ` | ${message.seen ? "Seen" : "Sent"}` : ""}
                </div>
              </div>
            );
          })
        )}
        {typingUserId ? <p className="small muted">Typing...</p> : null}
      </div>

      <form className="chat__composer" onSubmit={submit}>
        <input
          className="input"
          value={text}
          onChange={(event) => updateText(event.target.value)}
          placeholder="Write a message..."
        />
        <button className="btn btn--primary" type="submit">
          Send
        </button>
      </form>
    </div>
  );
}
