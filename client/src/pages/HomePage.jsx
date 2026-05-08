import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listingApi, metaApi } from "../api/services";
import ListingCard from "../components/ListingCard";
import { useAuth } from "../context/AuthContext";

const browseTabs = ["Category", "City", "Make", "Model", "Budget", "Body Type"];
const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
const iconMap = {
  Category: "🧩",
  City: "📍",
  Model: "🔤",
  Budget: "💰",
  "Body Type": "🚗",
};
const makeLogos = {
  Toyota: "https://cdn.simpleicons.org/toyota",
  Honda: "https://cdn.simpleicons.org/honda",
  Suzuki: "https://cdn.simpleicons.org/suzuki",
  Hyundai: "https://cdn.simpleicons.org/hyundai",
  Kia: "https://cdn.simpleicons.org/kia",
  Nissan: "https://cdn.simpleicons.org/nissan",
  Changan: "https://logo.clearbit.com/changan.com",
  MG: "https://logo.clearbit.com/mgmotor.eu",
  BMW: "https://cdn.simpleicons.org/bmw",
  Mercedes: "https://cdn.simpleicons.org/mercedes",
  Audi: "https://cdn.simpleicons.org/audi",
};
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
  const [stats, setStats] = useState(null);

  useEffect(() => {
    metaApi.options().then(({ data }) => setOptions(data));
    metaApi.stats().then(({ data }) => setStats(data));
    listingApi.list({ sort: "popular" }).then(({ data }) => {
      setListings(data.listings.slice(0, 12));
    });
  }, [options.cities]);

  const detectNearestCity = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoStatus("Location is not supported by this browser.");
      return;
    }

    setGeoStatus("Detecting your location...");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const current = { lat: position.coords.latitude, lon: position.coords.longitude };
        if (googleMapsKey) {
          try {
            const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${current.lat},${current.lon}&key=${googleMapsKey}`;
            const response = await fetch(geocodeUrl);
            const payload = await response.json();
            const cityComponent = payload?.results
              ?.flatMap((result) => result.address_components || [])
              .find((item) => item.types?.includes("locality") || item.types?.includes("administrative_area_level_2"));
            if (cityComponent?.long_name) {
              const matchedCity = options.cities.find((city) =>
                cityComponent.long_name.toLowerCase().includes(city.toLowerCase())
              );
              if (matchedCity) {
                setGeoCity(matchedCity);
                setForm((currentForm) => ({ ...currentForm, city: currentForm.city || matchedCity }));
                setGeoStatus(`Showing cars near ${matchedCity} (Google Maps).`);
                return;
              }
            }
          } catch (error) {
            // Fallback to nearest city calculation.
          }
        }
        const nearest = Object.entries(cityCoords).sort(
          (left, right) => distanceKm(current, left[1]) - distanceKm(current, right[1])
        )[0];
        if (nearest?.[0]) {
          setGeoCity(nearest[0]);
          setForm((currentForm) => ({ ...currentForm, city: currentForm.city || nearest[0] }));
          setGeoStatus(`Showing cars near ${nearest[0]}.`);
        }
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

    const mapCard = (label, query = {}, meta = {}) => ({ label, query, ...meta });

    switch (activeBrowseTab) {
      case "City":
        return options.cities.slice(0, 12).map((city) => mapCard(city, { city }, { mode: "text" }));
      case "Make":
        return options.brands.slice(0, 12).map((brand) => mapCard(brand, { brand }, { logo: makeLogos[brand], mode: "logo" }));
      case "Model":
        return models.map((model) => mapCard(model, { q: model }, { mode: "text" }));
      case "Budget":
        return [
          mapCard("Under 30 Lacs", { maxPrice: 3000000 }, { mode: "text" }),
          mapCard("30 to 50 Lacs", { minPrice: 3000000, maxPrice: 5000000 }, { mode: "text" }),
          mapCard("50 to 80 Lacs", { minPrice: 5000000, maxPrice: 8000000 }, { mode: "text" }),
          mapCard("80 Lacs+", { minPrice: 8000000 }, { mode: "text" }),
          mapCard("Budget Cars", { maxPrice: 2500000 }, { mode: "text" }),
          mapCard("Family Budget", { maxPrice: 4500000, bodyType: "Sedan" }, { mode: "text" }),
        ];
      case "Body Type":
        return options.bodyTypes.slice(0, 12).map((bodyType) => mapCard(bodyType, { bodyType }, { icon: "🚘", mode: "icon" }));
      case "Category":
      default:
        return [
          mapCard("5 Seater", { q: "5 Seater" }, { icon: "🧩", mode: "icon" }),
          mapCard("Automatic Cars", { transmission: "Automatic" }, { icon: "🧩", mode: "icon" }),
          mapCard("Family Cars", { bodyType: "SUV" }, { icon: "🧩", mode: "icon" }),
          mapCard("Big Cars", { bodyType: "SUV" }, { icon: "🧩", mode: "icon" }),
          mapCard("Small Cars", { bodyType: "Hatchback" }, { icon: "🧩", mode: "icon" }),
          mapCard("5 Door", { q: "5 Door" }, { icon: "🧩", mode: "icon" }),
          mapCard("Old Cars", { maxYear: 2018 }, { icon: "🧩", mode: "icon" }),
          mapCard("4 Door", { q: "4 Door" }, { icon: "🧩", mode: "icon" }),
          mapCard("Imported Cars", { q: "Imported" }, { icon: "🧩", mode: "icon" }),
          mapCard("1000cc Cars", { q: "1000cc" }, { icon: "🧩", mode: "icon" }),
          mapCard("1300cc Cars", { q: "1300cc" }, { icon: "🧩", mode: "icon" }),
          mapCard("Japanese Cars", { q: "Japanese" }, { icon: "🧩", mode: "icon" }),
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
        <div className="container">
          <div className="stats-grid home-stats-grid">
            <StatMini label="Visitors" value={stats?.visitors ?? 0} />
            <StatMini label="Buyers" value={stats?.buyers ?? 0} />
            <StatMini label="Sellers" value={stats?.sellers ?? 0} />
            <StatMini label="Admins" value={stats?.admins ?? 0} />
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
                {item.mode === "logo" && item.logo ? (
                  <img className="browse-card__logo" src={item.logo} alt={item.label} />
                ) : item.mode === "icon" ? (
                  <span className="browse-card__text-icon">{item.icon || iconMap[activeBrowseTab] || "🚗"}</span>
                ) : (
                  <span className="browse-card__icon" />
                )}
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

function StatMini({ label, value }) {
  return (
    <div className="card">
      <div className="card__body">
        <p className="card__sub">{label}</p>
        <p className="metric">{Number(value || 0).toLocaleString()}</p>
      </div>
    </div>
  );
}
