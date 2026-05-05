import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { chatApi, listingApi, metaApi } from "../api/services";
import ListingFormModal from "../components/ListingFormModal";
import { useAuth } from "../context/AuthContext";

const money = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

export default function SellerDashboardPage() {
  const { user, updateProfile } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");
  const [listings, setListings] = useState([]);
  const [threads, setThreads] = useState([]);
  const [options, setOptions] = useState({ brands: [], cities: [], bodyTypes: [], fuels: [], transmissions: [] });
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState({ name: "", phone: "", city: "" });

  const load = async () => {
    const [listingResponse, threadResponse, optionResponse] = await Promise.all([
      listingApi.mine(),
      chatApi.threads(),
      metaApi.options(),
    ]);
    setListings(listingResponse.data.listings);
    setThreads(threadResponse.data.threads);
    setOptions(optionResponse.data);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (user) setProfile({ name: user.name || "", phone: user.phone || "", city: user.city || "" });
  }, [user]);

  const stats = useMemo(
    () => ({
      total: listings.length,
      active: listings.filter((item) => item.status === "active").length,
      pending: listings.filter((item) => item.status === "pending").length,
      leads: threads.length,
    }),
    [listings, threads]
  );

  const removeListing = async (id) => {
    if (!window.confirm("Delete this listing?")) return;
    await listingApi.remove(id);
    toast.success("Listing deleted");
    load();
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    await updateProfile(profile);
  };

  return (
    <section className="section">
      <div className="container dashboard-layout">
        <aside className="dashboard-sidebar">
          <p className="dashboard-sidebar__title">Seller Panel</p>
          <button className={`dashboard-nav-btn ${activeSection === "overview" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("overview")}>Overview</button>
          <button className={`dashboard-nav-btn ${activeSection === "profile" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("profile")}>Profile</button>
          <button className={`dashboard-nav-btn ${activeSection === "listings" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("listings")}>My Listings</button>
          <button className={`dashboard-nav-btn ${activeSection === "leads" ? "dashboard-nav-btn--active" : ""}`} onClick={() => setActiveSection("leads")}>Lead Inbox</button>
        </aside>

        <div className="stack">
          <div className="section-head">
            <div>
              <p className="section-title">Seller Dashboard</p>
            </div>
            <button className="btn btn--primary" onClick={() => { setEditing(null); setOpen(true); }}>
              Add Listing
            </button>
          </div>

          {activeSection === "overview" ? (
            <div className="stats-grid">
              <Metric title="Total Listings" value={stats.total} />
              <Metric title="Active" value={stats.active} />
              <Metric title="Pending" value={stats.pending} />
              <Metric title="Lead Threads" value={stats.leads} />
            </div>
          ) : null}

          {activeSection === "profile" ? (
          <div className="card">
            <div className="card__body">
              <p className="section-title">Seller Profile</p>
              <div className="divider" />
              <form className="form-grid" onSubmit={saveProfile}>
                <input className="input" value={profile.name} onChange={(e) => setProfile((c) => ({ ...c, name: e.target.value }))} placeholder="Name" />
                <input className="input" value={profile.phone} onChange={(e) => setProfile((c) => ({ ...c, phone: e.target.value }))} placeholder="Phone" />
                <input className="input full-span" value={profile.city} onChange={(e) => setProfile((c) => ({ ...c, city: e.target.value }))} placeholder="City" />
                <div className="full-span">
                  <button className="btn btn--primary" type="submit">
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          </div>
          ) : null}

          {activeSection === "listings" ? (
          <div className="card">
            <div className="card__body">
              <p className="section-title">My Listings</p>
              <div className="divider" />
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Verified</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.map((listing) => (
                      <tr key={listing.id}>
                        <td>{listing.title}</td>
                        <td>{money.format(listing.price)}</td>
                        <td>{listing.status}</td>
                        <td>{listing.verified ? "Yes" : "No"}</td>
                        <td className="table-actions">
                          <button className="btn btn--ghost" onClick={() => { setEditing(listing); setOpen(true); }}>
                            Edit
                          </button>
                          <button className="btn btn--secondary" onClick={() => removeListing(listing.id)}>
                            Delete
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

          {activeSection === "leads" ? (
          <div className="card">
            <div className="card__body">
              <p className="section-title">Lead Inbox</p>
              <div className="divider" />
              <div className="stack">
                {threads.map((thread) => (
                  <div className="lead-card" key={thread.id}>
                    <div>
                      <strong>{thread.listing?.title}</strong>
                      <p className="small muted">Buyer: {thread.buyer?.name}</p>
                    </div>
                    <span className="small muted">{new Date(thread.lastMessageAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          ) : null}
        </div>
      </div>

      <ListingFormModal open={open} onClose={() => setOpen(false)} listing={editing} options={options} onSaved={load} allowStatus={false} />
    </section>
  );
}

function Metric({ title, value }) {
  return (
    <div className="card">
      <div className="card__body">
        <p className="card__sub">{title}</p>
        <p className="metric">{value}</p>
      </div>
    </div>
  );
}
