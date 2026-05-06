import { useEffect, useState } from "react";
import { chatApi } from "../api/services";
import { useAuth } from "../context/AuthContext";

export default function BuyerProfilePage() {
  const { user, updateProfile } = useAuth();
  const [threads, setThreads] = useState([]);
  const [profile, setProfile] = useState({ name: "", phone: "", city: "" });

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name || "", phone: user.phone || "", city: user.city || "" });
    }
  }, [user]);

  useEffect(() => {
    chatApi.threads().then(({ data }) => setThreads(data.threads || []));
  }, []);

  const save = async (event) => {
    event.preventDefault();
    await updateProfile(profile);
  };

  return (
    <section className="section">
      <div className="container stack">
        <div className="section-head">
          <div>
            <p className="section-title">Buyer Profile</p>
            <p className="section-subtitle">Manage your account information and chat activity.</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="card">
            <div className="card__body">
              <p className="card__sub">Total Chats</p>
              <p className="metric">{threads.length}</p>
            </div>
          </div>
          <div className="card">
            <div className="card__body">
              <p className="card__sub">Listing Chats</p>
              <p className="metric">{threads.filter((item) => item.kind === "listing").length}</p>
            </div>
          </div>
          <div className="card">
            <div className="card__body">
              <p className="card__sub">Direct Chats</p>
              <p className="metric">{threads.filter((item) => item.kind === "direct").length}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card__body">
            <form className="form-grid" onSubmit={save}>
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
      </div>
    </section>
  );
}
