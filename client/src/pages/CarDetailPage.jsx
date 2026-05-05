import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { listingApi } from "../api/services";
import ChatPanel from "../components/ChatPanel";
import { useAuth } from "../context/AuthContext";

const money = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

export default function CarDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [listing, setListing] = useState(null);
  const [verify, setVerify] = useState({ engineNo: "", chassisNo: "" });

  useEffect(() => {
    listingApi.one(id).then(({ data }) => setListing(data.listing));
  }, [id]);

  const videoId = useMemo(() => getVideoId(listing?.videoUrl), [listing?.videoUrl]);

  if (!listing) {
    return <div className="container section"><div className="card"><div className="card__body">Loading listing...</div></div></div>;
  }

  const submitVerify = async (event) => {
    event.preventDefault();
    try {
      const { data } = await listingApi.verify(listing.id, verify);
      setListing(data.listing);
      toast.success("Vehicle verified");
    } catch (error) {
      toast.error(error.response?.data?.message || "Verification failed");
    }
  };

  const ownerView = user?.id === listing.seller?.id && user?.role === "seller";
  const heroImage = normalizeImage(listing.images?.[0]);

  return (
    <section className="section">
      <div className="container detail-layout">
        <div className="stack">
          <div className="card">
            <img className="detail-hero" src={heroImage} alt={listing.title} />
            <div className="card__body">
              <div className="spread wrap">
                <div>
                  <p className="card__title detail-title">{listing.title}</p>
                  <p className="card__sub">{`${listing.city} | ${listing.year} | ${listing.views} views`}</p>
                </div>
                <div className="stack align-end">
                  <strong className="price-tag price-tag--xl">{money.format(listing.price || 0)}</strong>
                  <span className={`badge ${listing.verified ? "badge--success" : "badge--warning"}`}>
                    {listing.verified ? "Verified" : "Unverified"}
                  </span>
                </div>
              </div>
              <div className="divider" />
              <div className="spec-grid">
                <Spec label="Brand" value={listing.brand} />
                <Spec label="Model" value={`${listing.model} ${listing.variant}`} />
                <Spec label="Engine" value={listing.engine} />
                <Spec label="Transmission" value={listing.transmission} />
                <Spec label="Fuel" value={listing.fuel} />
                <Spec label="Mileage" value={`${listing.mileage?.toLocaleString()} km`} />
                <Spec label="City" value={listing.city} />
                <Spec label="Registered" value={listing.registeredIn} />
                <Spec label="Body Type" value={listing.bodyType} />
                <Spec label="Color" value={listing.color} />
                <Spec label="Engine No" value={listing.engineNo} />
                <Spec label="Chassis No" value={listing.chassisNo} />
              </div>
              <div className="divider" />
              <p className="card__title">Description</p>
              <p className="muted">{listing.description}</p>
              {listing.sourceName && listing.sourceUrl ? (
                <p className="small muted">
                  Source:{" "}
                  <a href={listing.sourceUrl} target="_blank" rel="noreferrer">
                    {listing.sourceName}
                  </a>
                </p>
              ) : null}
              <div className="tag-wrap">
                {listing.features?.map((feature) => (
                  <span className="badge" key={feature}>
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {videoId ? (
            <div className="card">
              <div className="card__body">
                <p className="card__title">Video Overview</p>
                <div className="divider" />
                <div className="video-embed">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                    title="Vehicle video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="stack">
          <div className="card">
            <div className="card__body">
              <p className="card__title">Seller Details</p>
              <p className="card__sub">{listing.seller?.name}</p>
              <div className="divider" />
              <p className="small muted">Email: {listing.seller?.email}</p>
              <p className="small muted">Phone: {listing.seller?.phone || "Available after contact"}</p>
              <p className="small muted">City: {listing.seller?.city}</p>
            </div>
          </div>

          <div className="card">
            <div className="card__body">
              <p className="card__title">Vehicle Verification</p>
              <p className="card__sub">Match engine and chassis numbers to mark a car verified.</p>
              <div className="divider" />
              <form className="stack" onSubmit={submitVerify}>
                <input className="input" placeholder="Engine No" value={verify.engineNo} onChange={(e) => setVerify((current) => ({ ...current, engineNo: e.target.value }))} />
                <input className="input" placeholder="Chassis No" value={verify.chassisNo} onChange={(e) => setVerify((current) => ({ ...current, chassisNo: e.target.value }))} />
                <button className="btn btn--primary" type="submit">
                  Verify Vehicle
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card__body">
              <p className="card__title">Chat with seller</p>
              <div className="divider" />
              <ChatPanel listingId={listing.id} user={user} isOwnerView={ownerView} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Spec({ label, value }) {
  return (
    <div className="spec-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function getVideoId(url) {
  if (!url) return "";
  const match = String(url).match(/(?:v=|youtu\.be\/)([\w-]+)/);
  return match?.[1] || "";
}

function normalizeImage(url) {
  if (!url) return "/images/placeholder-car.svg";
  if (url.startsWith("/")) return url;
  if (url.startsWith("http")) return url;
  return `${import.meta.env.VITE_SOCKET_URL || "http://localhost:5000"}${url}`;
}
