import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listingApi, locationApi, metaApi } from "../api/services";
import ListingCard from "../components/ListingCard";
import { useAuth } from "../context/AuthContext";

const browseTabs = ["Category", "City", "Make", "Model", "Budget", "Body Type"];
const cityCoords = {
  Lahore: { lat: 31.5204, lon: 74.3587 },
  Karachi: { lat: 24.8607, lon: 67.0011 },
  Islamabad: { lat: 33.6844, lon: 73.0479 },
  Rawalpindi: { lat: 33.5651, lon: 73.0169 },
  Multan: { lat: 30.1575, lon: 71.5249 },
  Faisalabad: { lat: 31.4504, lon: 73.135 },
  Peshawar: { lat: 34.0151, lon: 71.5249 },
  Quetta: { lat: 30.1798, lon: 66.975 },
};

function distanceKm(a, b) {
  const rad = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const haversine =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [options, setOptions] = useState({ brands: [], cities: [], bodyTypes: [] });
  const [listings, setListings] = useState([]);
  const [localityListings, setLocalityListings] = useState([]);
  const [form, setForm] = useState({ q: "", city: "", brand: "" });
  const [activeBrowseTab, setActiveBrowseTab] = useState("Category");
  const [geoCity, setGeoCity] = useState("");
  const [geoStatus, setGeoStatus] = useState("");

  useEffect(() => {
    metaApi.options().then(({ data }) => setOptions(data));
    listingApi.list({ sort: "popular" }).then(({ data }) => {
      setListings(data.listings.slice(0, 12));
    });
  }, []);

  const detectNearestCity = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus("Location is not supported by this browser.");
      return;
    }

    setGeoStatus("Detecting your location...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const current = { lat: position.coords.latitude, lon: position.coords.longitude };
        locationApi
          .nearestCity(current)
          .then(({ data }) => {
            setGeoCity(data.city);
            setForm((currentForm) => ({ ...currentForm, city: currentForm.city || data.city }));
            setGeoStatus(`Showing cars near ${data.city}.`);
          })
          .catch(() => {
            const nearest = Object.entries(cityCoords).sort(
              (left, right) => distanceKm(current, left[1]) - distanceKm(current, right[1])
            )[0];
            if (nearest?.[0]) {
              setGeoCity(nearest[0]);
              setForm((currentForm) => ({ ...currentForm, city: currentForm.city || nearest[0] }));
              setGeoStatus(`Showing cars near ${nearest[0]}.`);
            }
          });
      },
      () => setGeoStatus("Location permission was not granted."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, []);

  useEffect(() => {
    if (user?.city) return;
    detectNearestCity();
  }, [detectNearestCity, user?.city]);

  useEffect(() => {
    const preferredCity = user?.city || form.city || geoCity || "";
    const params = preferredCity ? { city: preferredCity, sort: "popular" } : { sort: "popular" };
    listingApi.list(params).then(({ data }) => {
      setLocalityListings(data.listings.slice(0, 6));
      if (!user?.city && !form.city && data.listings[0]?.city) {
        setForm((current) => ({ ...current, city: current.city || data.listings[0].city }));
      }
    });
  }, [form.city, geoCity, user?.city]);

  const submit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (form.q) params.set("q", form.q);
    if (form.city) params.set("city", form.city);
    if (form.brand) params.set("brand", form.brand);
    navigate(`/listings${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleCityChange = async (city) => {
    setForm((current) => ({ ...current, city }));
  };

  const locationTitle = useMemo(
    () => {
      const city = user?.city || form.city || geoCity;
      return city ? `Cars recommended for ${city}` : "Location based recommendation";
    },
    [form.city, geoCity, user?.city]
  );

  const browseCards = useMemo(() => {
    const models = [...new Set(listings.map((item) => item.model).filter(Boolean))].slice(0, 12);

    const mapCard = (label, query = {}, icon = "category") => ({ label, query, icon });

    switch (activeBrowseTab) {
      case "City":
        return options.cities.slice(0, 12).map((city) => mapCard(city, { city }, "text"));
      case "Make":
        return options.brands.slice(0, 12).map((brand) => mapCard(brand, { brand }, "brand"));
      case "Model":
        return models.map((model) => mapCard(model, { q: model }, "text"));
      case "Budget":
        return [
          mapCard("Under 30 Lacs", { maxPrice: 3000000 }, "text"),
          mapCard("30 to 50 Lacs", { minPrice: 3000000, maxPrice: 5000000 }, "text"),
          mapCard("50 to 80 Lacs", { minPrice: 5000000, maxPrice: 8000000 }, "text"),
          mapCard("80 Lacs+", { minPrice: 8000000 }, "text"),
          mapCard("Budget Cars", { maxPrice: 2500000 }, "text"),
          mapCard("Family Budget", { maxPrice: 4500000, bodyType: "Sedan" }, "text"),
        ];
      case "Body Type":
        return options.bodyTypes.slice(0, 12).map((bodyType) => mapCard(bodyType, { bodyType }, "body"));
      case "Category":
      default:
        return [
          mapCard("5 Seater", { q: "5 Seater" }),
          mapCard("Automatic Cars", { transmission: "Automatic" }),
          mapCard("Family Cars", { bodyType: "SUV" }),
          mapCard("Big Cars", { bodyType: "SUV" }),
          mapCard("Small Cars", { bodyType: "Hatchback" }),
          mapCard("5 Door", { q: "5 Door" }),
          mapCard("Old Cars", { maxYear: 2018 }),
          mapCard("4 Door", { q: "4 Door" }),
          mapCard("Imported Cars", { q: "Imported" }),
          mapCard("1000cc Cars", { q: "1000cc" }),
          mapCard("1300cc Cars", { q: "1300cc" }),
          mapCard("Japanese Cars", { q: "Japanese" }),
        ];
    }
  }, [activeBrowseTab, listings, options.bodyTypes, options.brands, options.cities]);

  const goToListings = (query = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, value);
      }
    });
    navigate(`/listings${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <>
      <section className="hero-pakwheels">
        <div className="container hero-pakwheels__inner">
          <h1 className="hero-pakwheels__title">Find Used Cars in Pakistan</h1>
          <p className="hero-pakwheels__subtitle">With thousands of cars, we have just the right one for you</p>

          <form className="hero-pakwheels__search" onSubmit={submit}>
            <input
              className="hero-pakwheels__field"
              placeholder="Car Make or Model"
              value={form.q}
              onChange={(event) => setForm((current) => ({ ...current, q: event.target.value }))}
            />
            <select className="hero-pakwheels__field" value={form.city} onChange={(event) => handleCityChange(event.target.value)}>
              <option value="">All Cities</option>
              {options.cities.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
            <select
              className="hero-pakwheels__field"
              value={form.brand}
              onChange={(event) => setForm((current) => ({ ...current, brand: event.target.value }))}
            >
              <option value="">All Makes</option>
              {options.brands.map((brand) => (
                <option key={brand}>{brand}</option>
              ))}
            </select>
            <button className="hero-pakwheels__button" type="submit">
              Search
            </button>
          </form>
          <button className="hero-location-btn" type="button" onClick={detectNearestCity}>
            Use my live location
          </button>
          {geoStatus ? <p className="hero-location-note">{geoStatus}</p> : null}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="section-title">{locationTitle}</p>
            </div>
            <Link className="btn btn--ghost" to="/listings">
              View all
            </Link>
          </div>

          <div className="horizontal-cards">
            {localityListings.map((listing) => (
              <Link className="mini-reco-card" key={listing.id} to={`/cars/${listing.id}`}>
                <strong>{listing.title}</strong>
                <span>{listing.city}</span>
                <small>PKR {Number(listing.price || 0).toLocaleString()}</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container browse-box">
          <div className="section-head">
            <div>
              <p className="section-title">Browse Used Cars</p>
            </div>
          </div>

          <div className="browse-tabs">
            {browseTabs.map((tab) => (
              <button
                key={tab}
                className={`browse-tab ${activeBrowseTab === tab ? "browse-tab--active" : ""}`}
                type="button"
                onClick={() => setActiveBrowseTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="browse-card-grid">
            {browseCards.map((item) => (
              <button
                key={`${activeBrowseTab}-${item.label}`}
                type="button"
                className="browse-card"
                onClick={() => goToListings(item.query)}
              >
                <span className={`browse-card__icon browse-card__icon--${item.icon}`}>
                  {item.icon === "brand" || item.icon === "text" ? item.label.slice(0, 2).toUpperCase() : ""}
                </span>
                <strong>{item.label}</strong>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="section-title">Featured Listings</p>
              <p className="section-subtitle">
                {user ? `Welcome ${user.name}, these listings are loaded from the AutoMart database.` : "A few featured cars from the current marketplace."}
              </p>
            </div>
          </div>

          <div className="listing-grid">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container dual-cta">
          <Link className="explore-card" to="/listings?sort=createdAt">
            <strong>Explore New Cars</strong>
            <span>See fresh marketplace arrivals and latest seller posts.</span>
          </Link>
          <Link className="explore-card" to="/listings?q=Old%20Cars">
            <strong>Explore Old Cars</strong>
            <span>Browse older and budget-friendly vehicles in one click.</span>
          </Link>
        </div>
      </section>
    </>
  );
}
