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
  }, [selectedThread]);

  useEffect(() => {
    if (!socket || !selectedThread) return undefined;

    socket.emit("thread:join", selectedThread.id);
    const handleMessage = (message) => {
      if (message.thread === selectedThread.id) {
        setMessages((current) => [...current, message]);
      }
    };

    socket.on("message:new", handleMessage);
    return () => socket.off("message:new", handleMessage);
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
    setText("");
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
                  <span>{thread.kind === "direct" ? thread.otherUser?.role : thread.otherUser?.name}</span>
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
            </div>

            <div className="chat__thread chat__thread--page">
              {messages.map((message) => {
                const mine = message.sender?.id === user?.id;
                return (
                  <div key={message.id} className={`bubble ${mine ? "bubble--me" : ""}`}>
                    <div>{message.text}</div>
                    <div className="bubble__meta">{mine ? "You" : message.sender?.name} | {new Date(message.createdAt).toLocaleString()}</div>
                  </div>
                );
              })}
            </div>

            <form className="chat__composer" onSubmit={sendMessage}>
              <input className="input" value={text} onChange={(event) => setText(event.target.value)} placeholder="Write a message..." />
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
