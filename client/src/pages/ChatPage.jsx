import { useEffect, useState } from "react";
import { chatApi } from "../api/services";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../hooks/useSocket";

export default function ChatPage() {
  const { user } = useAuth();
  const socket = useSocket(Boolean(user));
  const [threads, setThreads] = useState([]);
  const [sellerUsers, setSellerUsers] = useState([]);
  const [selectedThread, setSelectedThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [typingUserId, setTypingUserId] = useState("");

  const loadThreads = async () => {
    const { data } = await chatApi.threads();
    setThreads(data.threads);
    if (!selectedThread && data.threads[0]) {
      setSelectedThread(data.threads[0]);
    }
  };

  useEffect(() => {
    loadThreads();
    if (user?.role !== "admin") {
      chatApi.users({ role: "seller" }).then(({ data }) => setSellerUsers(data.users));
    }
  }, []);

  useEffect(() => {
    if (!selectedThread) return;
    chatApi.messages(selectedThread.id).then(({ data }) => setMessages(data.messages));
    chatApi.markSeen(selectedThread.id).catch(() => {});
  }, [selectedThread]);

  useEffect(() => {
    if (!socket || !selectedThread) return undefined;

    socket.emit("thread:join", selectedThread.id);
    socket.emit("presence:get");
    const handleMessage = (message) => {
      if (message.thread === selectedThread.id) {
        setMessages((current) => [...current, message]);
        if (message.sender?.id !== user?.id) {
          socket.emit("thread:seen", { threadId: selectedThread.id });
        }
      }
    };
    const handlePresence = (payload) => setOnlineUserIds(payload.userIds || []);
    const handleTyping = ({ threadId, userId, isTyping }) => {
      if (threadId !== selectedThread.id) return;
      setTypingUserId(isTyping ? userId : "");
    };
    const handleSeen = ({ threadId }) => {
      if (threadId !== selectedThread.id) return;
      setMessages((current) =>
        current.map((item) => (item.sender?.id === user?.id ? { ...item, seen: true } : item))
      );
    };

    socket.on("message:new", handleMessage);
    socket.on("presence:update", handlePresence);
    socket.on("thread:typing", handleTyping);
    socket.on("thread:seen", handleSeen);
    socket.emit("thread:seen", { threadId: selectedThread.id });
    return () => {
      socket.off("message:new", handleMessage);
      socket.off("presence:update", handlePresence);
      socket.off("thread:typing", handleTyping);
      socket.off("thread:seen", handleSeen);
    };
  }, [socket, selectedThread]);

  const startDirectChat = async () => {
    if (!recipientId) return;
    const { data } = await chatApi.createDirectThread(recipientId);
    await loadThreads();
    setSelectedThread(data.thread);
  };

  const sendMessage = (event) => {
    event.preventDefault();
    if (!socket || !selectedThread || !text.trim()) return;
    socket.emit("message:send", { threadId: selectedThread.id, text });
    socket.emit("thread:typing", { threadId: selectedThread.id, isTyping: false });
    setText("");
  };

  const sendMessageFallback = async (event) => {
    event.preventDefault();
    if (!selectedThread || !text.trim()) return;
    const messageText = text;
    setText("");
    if (socket?.connected) {
      socket.emit("message:send", { threadId: selectedThread.id, text: messageText });
      socket.emit("thread:typing", { threadId: selectedThread.id, isTyping: false });
      return;
    }
    const { data } = await chatApi.sendMessage(selectedThread.id, messageText);
    setMessages((current) => [...current, data.message]);
    loadThreads();
  };

  const onTyping = (value) => {
    setText(value);
    if (!socket || !selectedThread) return;
    socket.emit("thread:typing", { threadId: selectedThread.id, isTyping: Boolean(value.trim()) });
  };

  if (user?.role === "admin") {
    return (
      <section className="section">
        <div className="container card">
          <div className="card__body">Admin cannot use direct chat.</div>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container chat-page">
        <aside className="card chat-page__sidebar">
          <div className="card__body stack">
            <p className="section-title">Chat with seller</p>

            <div className="stack">
              <select className="select" value={recipientId} onChange={(event) => setRecipientId(event.target.value)}>
                <option value="">Start seller chat</option>
                {sellerUsers
                  .filter((item) => item.id !== user?.id)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
              <button className="btn btn--primary" type="button" onClick={startDirectChat}>
                Start Chat
              </button>
            </div>

            <div className="stack">
              {threads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  className={`chat-thread-btn ${selectedThread?.id === thread.id ? "chat-thread-btn--active" : ""}`}
                  onClick={() => setSelectedThread(thread)}
                >
                  <strong>{thread.kind === "direct" ? thread.otherUser?.name : thread.listing?.title}</strong>
                  <span>
                    {thread.kind === "direct" ? thread.otherUser?.role : thread.otherUser?.name}
                    {onlineUserIds.includes(thread.otherUser?.id) ? " • online" : " • offline"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="card">
          <div className="card__body stack">
            <div>
              <p className="section-title">
                {selectedThread
                  ? selectedThread.kind === "direct"
                    ? selectedThread.otherUser?.name
                    : selectedThread.listing?.title
                  : "Select a thread"}
              </p>
              {selectedThread?.otherUser ? (
                <p className="small muted">
                  {onlineUserIds.includes(selectedThread.otherUser.id) ? "Active now" : "Currently offline"}
                </p>
              ) : null}
            </div>

            <div className="chat__thread chat__thread--page">
              {messages.map((message) => {
                const mine = message.sender?.id === user?.id;
                return (
                  <div key={message.id} className={`bubble ${mine ? "bubble--me" : ""}`}>
                    <div>{message.text}</div>
                    <div className="bubble__meta">
                      {mine ? "You" : message.sender?.name} | {new Date(message.createdAt).toLocaleString()}
                      {mine ? ` | ${message.seen ? "Seen" : "Sent"}` : ""}
                    </div>
                  </div>
                );
              })}
              {typingUserId && typingUserId !== user?.id ? <p className="small muted">Typing...</p> : null}
            </div>

            <form className="chat__composer" onSubmit={sendMessageFallback}>
              <input className="input" value={text} onChange={(event) => onTyping(event.target.value)} placeholder="Write a message..." />
              <button className="btn btn--primary" type="submit">
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
