import { Link } from "react-router-dom";

const money = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

export default function ListingCard({ listing }) {
  const image = listing.images?.[0] ? normalizeImage(listing.images[0]) : "/images/placeholder-car.svg";

  return (
    <article className="card listing-card">
      <img className="listing-card__img" src={image} alt={listing.title} />
      <div className="card__body">
        <div className="listing-card__badges">
          <span className="badge">{listing.brand}</span>
          {listing.verified ? <span className="badge badge--success">Verified</span> : null}
        </div>
        <p className="card__title">{listing.title}</p>
        <p className="card__sub">
          {listing.city} | {listing.mileage?.toLocaleString()} km | {listing.transmission}
        </p>
        <div className="listing-card__specs">
          <span>{listing.fuel}</span>
          <span>{listing.engine}</span>
          <span>{listing.color}</span>
        </div>
        <div className="listing-card__meta">
          <span>{money.format(listing.price || 0)}</span>
          <small>{listing.year} | {listing.bodyType}</small>
        </div>
        <div className="card__actions">
          <Link className="btn btn--primary" to={`/cars/${listing.id}`}>
            View Details
          </Link>
          <Link className="btn btn--ghost" to={`/listings?brand=${encodeURIComponent(listing.brand)}`}>
            More {listing.brand}
          </Link>
        </div>
      </div>
    </article>
  );
}

function normalizeImage(url) {
  if (url.startsWith("/")) return url;
  if (url.startsWith("http")) return url;
  return `${import.meta.env.VITE_SOCKET_URL || "http://localhost:5000"}${url}`;
}
