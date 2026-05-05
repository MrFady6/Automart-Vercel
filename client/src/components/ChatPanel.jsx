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
    if (!socket || !thread) return undefined;

    socket.emit("thread:join", thread.id);
    const handleMessage = (message) => {
      if (message.thread === thread.id) {
        setMessages((current) => [...current, message]);
      }
    };

    socket.on("message:new", handleMessage);
    return () => socket.off("message:new", handleMessage);
  }, [socket, thread]);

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
    setText("");
  };

  return (
    <div className="chat">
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
                  {mine ? "You" : message.sender?.name} • {new Date(message.createdAt).toLocaleString()}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form className="chat__composer" onSubmit={submit}>
        <input
          className="input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write a message..."
        />
        <button className="btn btn--primary" type="submit">
          Send
        </button>
      </form>
    </div>
  );
}
