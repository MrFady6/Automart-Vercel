import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { adminApi } from "../api/services";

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
    setOverview(overviewResponse.data.overview);
    setDatabase(databaseResponse.data.database);
    setUsers(usersResponse.data.users);
    setListings(listingsResponse.data.listings);
    setChatThreads(chatResponse.data.threads);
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
              <div className="analytics-grid">
                <DonutChart title="User Roles" data={overview.roleStats || []} />
                <VerticalBars title="Top Cities" data={overview.cityStats || []} />
                <HorizontalBars title="Brands" data={overview.brandStats || []} />
                <TrendChart title="Listing Trend" data={overview.monthlyListings || []} />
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

function maxValue(data) {
  return Math.max(1, ...data.map((item) => Number(item.value || 0)));
}

function DonutChart({ title, data }) {
  const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0) || 1;
  const primary = data[0]?.value || 0;
  const angle = Math.round((primary / total) * 360);
  return (
    <div className="card">
      <div className="card__body chart-card">
        <p className="section-title">{title}</p>
        <div className="donut-chart" style={{ "--angle": `${angle}deg` }}>
          <span>{total}</span>
        </div>
        <ChartLegend data={data} />
      </div>
    </div>
  );
}

function VerticalBars({ title, data }) {
  const max = maxValue(data);
  return (
    <div className="card">
      <div className="card__body chart-card">
        <p className="section-title">{title}</p>
        <div className="bar-chart">
          {data.slice(0, 6).map((item) => (
            <div className="bar-chart__item" key={item.label}>
              <span style={{ height: `${Math.max(12, (item.value / max) * 100)}%` }} />
              <small>{item.label}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HorizontalBars({ title, data }) {
  const max = maxValue(data);
  return (
    <div className="card">
      <div className="card__body chart-card">
        <p className="section-title">{title}</p>
        <div className="hbar-chart">
          {data.slice(0, 6).map((item) => (
            <div className="hbar-chart__row" key={item.label}>
              <span>{item.label}</span>
              <div><i style={{ width: `${Math.max(8, (item.value / max) * 100)}%` }} /></div>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TrendChart({ title, data }) {
  const max = maxValue(data);
  return (
    <div className="card">
      <div className="card__body chart-card">
        <p className="section-title">{title}</p>
        <div className="trend-chart">
          {data.length ? data.map((item) => (
            <div className="trend-chart__point" key={item.label} style={{ "--level": `${Math.max(8, (item.value / max) * 100)}%` }}>
              <span />
              <small>{item.label}</small>
            </div>
          )) : <p className="muted small">No listing trend yet.</p>}
        </div>
      </div>
    </div>
  );
}

function ChartLegend({ data }) {
  return (
    <div className="chart-legend">
      {data.map((item) => (
        <span key={item.label}>{item.label}: {item.value}</span>
      ))}
    </div>
  );
}
