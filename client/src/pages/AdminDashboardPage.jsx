import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { adminApi, metaApi } from "../api/services";

const initialUserForm = {
  name: "",
  email: "",
  password: "",
  role: "buyer",
  city: "Lahore",
  phone: "",
  status: "active",
};

export default function AdminDashboardPage() {
  const [activeSection, setActiveSection] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [database, setDatabase] = useState(null);
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [chatThreads, setChatThreads] = useState([]);
  const [platformStats, setPlatformStats] = useState(null);
  const [selectedThreadId, setSelectedThreadId] = useState("");
  const [threadMessages, setThreadMessages] = useState([]);
  const [threadReview, setThreadReview] = useState({ reviewStatus: "open", adminNote: "" });
  const [open, setOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(initialUserForm);

  const load = async () => {
    const [overviewResponse, databaseResponse, usersResponse, listingsResponse, chatResponse] = await Promise.all([
      adminApi.overview(),
      adminApi.database(),
      adminApi.users(),
      adminApi.listings(),
      adminApi.chatThreads(),
    ]);
    const statsResponse = await metaApi.stats();
    setOverview(overviewResponse.data.overview);
    setDatabase(databaseResponse.data.database);
    setUsers(usersResponse.data.users);
    setListings(listingsResponse.data.listings);
    setChatThreads(chatResponse.data.threads);
    setPlatformStats(statsResponse.data);
    if (!selectedThreadId && chatResponse.data.threads[0]) {
      setSelectedThreadId(chatResponse.data.threads[0].id);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selectedThreadId) return;
    adminApi.chatMessages(selectedThreadId).then(({ data }) => {
      setThreadMessages(data.messages);
      setThreadReview({
        reviewStatus: data.thread.reviewStatus || "open",
        adminNote: data.thread.adminNote || "",
      });
    });
  }, [selectedThreadId]);

  const toggleUser = async (user) => {
    await adminApi.setUserStatus(user.id, user.status === "active" ? "blocked" : "active");
    toast.success("User status updated");
    load();
  };

  const moderate = async (listing, payload) => {
    await adminApi.moderateListing(listing.id, payload);
    toast.success("Listing updated");
    load();
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm(initialUserForm);
    setOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role || "buyer",
      city: user.city || "Lahore",
      phone: user.phone || "",
      status: user.status || "active",
    });
    setOpen(true);
  };

  const submitUser = async (event) => {
    event.preventDefault();
    try {
      if (editingUser) {
        await adminApi.updateUser(editingUser.id, form);
        toast.success("User updated");
      } else {
        await adminApi.createUser(form);
        toast.success("User created");
      }
      setOpen(false);
      setEditingUser(null);
      setForm(initialUserForm);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save user");
    }
  };

  const saveThreadReview = async () => {
    if (!selectedThreadId) return;
    await adminApi.reviewChatThread(selectedThreadId, threadReview);
    toast.success("Chat review saved");
    load();
  };

  const selectedThread = useMemo(
    () => chatThreads.find((thread) => thread.id === selectedThreadId) || null,
    [chatThreads, selectedThreadId]
  );
  const overviewChart = useMemo(() => {
    if (!overview) return [];
    const points = [
      { label: "Users", value: Number(overview.users || 0), color: "#0ea5e9" },
      { label: "Listings", value: Number(overview.listings || 0), color: "#22c55e" },
      { label: "Chats", value: Number(overview.chats || 0), color: "#a855f7" },
      { label: "Suspicious", value: Number(overview.suspiciousListings || 0), color: "#f97316" },
    ];
    const maxValue = Math.max(...points.map((item) => item.value), 1);
    return points.map((item) => ({
      ...item,
      height: Math.max(8, Math.round((item.value / maxValue) * 150)),
    }));
  }, [overview]);

  return (
    <section className="section">
      <div className="container dashboard-layout">
        <aside className="dashboard-sidebar">
          <p className="dashboard-sidebar__title">Admin Panel</p>
          <button className={`dashboard-nav-btn ${activeSection === "overview" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("overview")}>Overview</button>
          <button className={`dashboard-nav-btn ${activeSection === "database" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("database")}>Database</button>
          <button className={`dashboard-nav-btn ${activeSection === "chat" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("chat")}>Chat Monitor</button>
          <button className={`dashboard-nav-btn ${activeSection === "users" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("users")}>Users</button>
          <button className={`dashboard-nav-btn ${activeSection === "listings" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("listings")}>Listings</button>
        </aside>

        <div className="stack">
          <div className="section-head">
            <div>
              <p className="section-title">Admin Dashboard</p>
            </div>
            <button className="btn btn--primary" onClick={openCreate}>
              Create New User
            </button>
          </div>

          {overview && activeSection === "overview" ? (
            <>
              <div className="stats-grid">
                <Stat label="Users" value={overview.users} />
                <Stat label="Listings" value={overview.listings} />
                <Stat label="Chats" value={overview.chats} />
                <Stat label="Suspicious" value={overview.suspiciousListings} />
              </div>
              {platformStats ? (
                <div className="stats-grid">
                  <Stat label="Visitors" value={platformStats.visitors} />
                  <Stat label="Buyers" value={platformStats.buyers} />
                  <Stat label="Sellers" value={platformStats.sellers} />
                  <Stat label="Admins" value={platformStats.admins} />
                </div>
              ) : null}
              <div className="admin-overview-grid">
                <div className="card">
                  <div className="card__body mini-chart">
                    <p className="section-title">Bar Chart</p>
                    <div className="divider" />
                    <div className="admin-chart">
                      {overviewChart.map((item) => (
                        <div className="admin-chart__item" key={item.label}>
                          <div className="admin-chart__bar-wrap">
                            <div className="admin-chart__bar" style={{ height: `${item.height}px`, background: item.color }} />
                          </div>
                          <strong className="admin-chart__value">{item.value}</strong>
                          <span className="admin-chart__label">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="card">
                  <div className="card__body mini-chart mini-chart--line">
                    <p className="section-title">Line Chart</p>
                    <div className="divider" />
                    <svg viewBox="0 0 320 120" preserveAspectRatio="none">
                      <polyline fill="none" stroke="#0ea5e9" strokeWidth="3" points="10,95 95,58 170,42 250,86 310,34" />
                    </svg>
                  </div>
                </div>
                <div className="card">
                  <div className="card__body mini-chart mini-chart--area">
                    <p className="section-title">Area Chart</p>
                    <div className="divider" />
                    <svg viewBox="0 0 320 120" preserveAspectRatio="none">
                      <polygon fill="rgba(34,197,94,0.25)" points="0,110 30,95 90,65 150,72 210,45 270,58 320,35 320,120 0,120" />
                      <polyline fill="none" stroke="#22c55e" strokeWidth="3" points="0,110 30,95 90,65 150,72 210,45 270,58 320,35" />
                    </svg>
                  </div>
                </div>
                <div className="card">
                  <div className="card__body mini-chart mini-chart--donut">
                    <p className="section-title">Donut Chart</p>
                    <div className="divider" />
                    <div className="ring" />
                    <span className="admin-chart__label">Verified vs flagged share</span>
                  </div>
                </div>
              </div>
            </>
          ) : null}

          {database && activeSection === "database" ? (
            <div className="card">
              <div className="card__body stack">
                <div>
                  <p className="section-title">Database Dashboard</p>
                </div>
                <div className="stats-grid">
                  <Stat label="Collections" value={database.collections} />
                  <Stat label="Documents" value={database.documents} />
                  <Stat label="Indexes" value={database.indexes} />
                  <Stat label="DB Name" value={database.name} />
                </div>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Collection</th>
                        <th>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {database.modelStats?.map((item) => (
                        <tr key={item.name}>
                          <td>{item.name}</td>
                          <td>{item.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {activeSection === "chat" ? (
            <div className="chat-page">
              <aside className="card chat-page__sidebar">
                <div className="card__body stack">
                  <p className="section-title">Chat with seller</p>
                  {chatThreads.map((thread) => (
                    <button
                      key={thread.id}
                      type="button"
                      className={`chat-thread-btn ${selectedThreadId === thread.id ? "chat-thread-btn--active" : ""}`}
                      onClick={() => setSelectedThreadId(thread.id)}
                    >
                      <strong>{thread.listing?.title || `${thread.buyer?.name} / ${thread.seller?.name}`}</strong>
                      <span>{`${thread.buyer?.name} -> ${thread.seller?.name}`}</span>
                      <span>{thread.reviewStatus} | {thread.messageCount} messages</span>
                    </button>
                  ))}
                </div>
              </aside>

              <div className="card">
                <div className="card__body stack">
                  {selectedThread ? (
                    <>
                      <div className="section-head">
                        <div>
                          <p className="section-title">{selectedThread.listing?.title || "Direct Chat Thread"}</p>
                          <p className="section-subtitle">
                            Buyer: {selectedThread.buyer?.name} | Seller: {selectedThread.seller?.name}
                          </p>
                        </div>
                      </div>

                      <div className="form-grid">
                        <select className="select" value={threadReview.reviewStatus} onChange={(e) => setThreadReview((current) => ({ ...current, reviewStatus: e.target.value }))}>
                          <option value="open">Open</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="flagged">Flagged</option>
                        </select>
                        <input className="input" placeholder="Admin note" value={threadReview.adminNote} onChange={(e) => setThreadReview((current) => ({ ...current, adminNote: e.target.value }))} />
                      </div>

                      <button className="btn btn--primary" type="button" onClick={saveThreadReview}>
                        Save Chat Review
                      </button>

                      <div className="chat__thread chat__thread--page">
                        {threadMessages.map((message) => (
                          <div key={message.id} className="bubble">
                            <div>{message.text}</div>
                            <div className="bubble__meta">
                              {message.sender?.name} | {message.sender?.role} | {new Date(message.createdAt).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="muted">Select a chat thread to monitor messages and add admin review notes.</p>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {activeSection === "users" ? (
            <div className="card">
              <div className="card__body">
                <p className="section-title">Users</p>
                <div className="divider" />
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id}>
                          <td>{user.name}</td>
                          <td>{user.email}</td>
                          <td>{user.role}</td>
                          <td>{user.status}</td>
                          <td className="table-actions">
                            <button className="btn btn--ghost" onClick={() => openEdit(user)}>
                              Edit
                            </button>
                            {user.role === "admin" ? null : (
                              <button className="btn btn--secondary" onClick={() => toggleUser(user)}>
                                {user.status === "active" ? "Block" : "Unblock"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}

          {activeSection === "listings" ? (
            <div className="card">
              <div className="card__body">
                <p className="section-title">Listings Moderation</p>
                <div className="divider" />
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Vehicle</th>
                        <th>Seller</th>
                        <th>Status</th>
                        <th>Flags</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listings.map((listing) => (
                        <tr key={listing.id}>
                          <td>{listing.title}</td>
                          <td>{listing.seller?.name}</td>
                          <td>{listing.status}</td>
                          <td>{listing.verified ? "Verified " : ""}{listing.suspicious ? "Suspicious" : ""}</td>
                          <td className="table-actions">
                            <button className="btn btn--secondary" onClick={() => moderate(listing, { status: listing.status === "active" ? "disabled" : "active" })}>
                              {listing.status === "active" ? "Disable" : "Activate"}
                            </button>
                            <button className="btn btn--ghost" onClick={() => moderate(listing, { verified: !listing.verified })}>
                              {listing.verified ? "Unverify" : "Verify"}
                            </button>
                            <button className="btn btn--secondary" onClick={() => moderate(listing, { suspicious: !listing.suspicious })}>
                              {listing.suspicious ? "Clear Flag" : "Flag"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="modal-shell">
          <div className="modal-shell__backdrop" onClick={() => setOpen(false)} />
          <div className="modal-shell__panel card">
            <div className="card__body">
              <div className="section-head">
                <div>
                  <p className="section-title">{editingUser ? "Edit User" : "Create New User"}</p>
                  <p className="section-subtitle">Manage system access from the admin dashboard.</p>
                </div>
                <button className="btn btn--ghost" type="button" onClick={() => setOpen(false)}>
                  Close
                </button>
              </div>
              <div className="divider" />
              <form className="form-grid" onSubmit={submitUser}>
                <input className="input" placeholder="Full name" value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} required />
                <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))} required />
                <input className="input" type="password" placeholder={editingUser ? "Leave blank to keep password" : "Password"} value={form.password} onChange={(e) => setForm((c) => ({ ...c, password: e.target.value }))} />
                <select className="select" value={form.role} onChange={(e) => setForm((c) => ({ ...c, role: e.target.value }))}>
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                  <option value="admin">Admin</option>
                </select>
                <input className="input" placeholder="City" value={form.city} onChange={(e) => setForm((c) => ({ ...c, city: e.target.value }))} />
                <input className="input" placeholder="Phone" value={form.phone} onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))} />
                <select className="select full-span" value={form.status} onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))}>
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
                </select>
                <div className="row full-span">
                  <button className="btn btn--primary" type="submit">
                    {editingUser ? "Save Changes" : "Create User"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <div className="card__body">
        <p className="card__sub">{label}</p>
        <p className="metric">{value}</p>
      </div>
    </div>
  );
}
