import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { listingApi, metaApi } from "../api/services";
import ListingCard from "../components/ListingCard";

const defaults = {
  q: "",
  brand: "",
  city: "",
  bodyType: "",
  fuel: "",
  transmission: "",
  minPrice: "",
  maxPrice: "",
  minYear: "",
  maxYear: "",
  maxMileage: "",
  sort: "createdAt",
  onlyVerified: false,
};

export default function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(defaults);
  const [options, setOptions] = useState({ brands: [], cities: [], bodyTypes: [], fuels: [], transmissions: [] });
  const [listings, setListings] = useState([]);

  useEffect(() => {
    const next = { ...defaults };
    for (const [key, value] of searchParams.entries()) next[key] = value === "true" ? true : value;
    setFilters(next);
  }, [searchParams]);

  useEffect(() => {
    metaApi.options().then(({ data }) => setOptions(data));
  }, []);

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "" && value !== false));
    listingApi.list(params).then(({ data }) => setListings(data.listings));
  }, [filters]);

  const updateFilters = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    const params = new URLSearchParams();
    Object.entries(next).forEach(([entryKey, entryValue]) => {
      if (entryValue !== "" && entryValue !== false) params.set(entryKey, entryValue);
    });
    setSearchParams(params);
  };

  return (
    <section className="section">
      <div className="container listings-layout">
        <aside className="card listings-sidebar">
          <div className="card__body stack">
            <div>
              <p className="section-title">Search Filters</p>
              <p className="section-subtitle">Use any combination to find the exact car.</p>
            </div>

            <input className="input" placeholder="Search..." value={filters.q} onChange={(e) => updateFilters("q", e.target.value)} />
            <select className="select" value={filters.city} onChange={(e) => updateFilters("city", e.target.value)}>
              <option value="">City</option>
              {options.cities.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select className="select" value={filters.brand} onChange={(e) => updateFilters("brand", e.target.value)}>
              <option value="">Make</option>
              {options.brands.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select className="select" value={filters.bodyType} onChange={(e) => updateFilters("bodyType", e.target.value)}>
              <option value="">Body Type</option>
              {options.bodyTypes.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select className="select" value={filters.fuel} onChange={(e) => updateFilters("fuel", e.target.value)}>
              <option value="">Fuel</option>
              {options.fuels.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <select className="select" value={filters.transmission} onChange={(e) => updateFilters("transmission", e.target.value)}>
              <option value="">Transmission</option>
              {options.transmissions.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <div className="form-grid">
              <input className="input" type="number" placeholder="Min Price" value={filters.minPrice} onChange={(e) => updateFilters("minPrice", e.target.value)} />
              <input className="input" type="number" placeholder="Max Price" value={filters.maxPrice} onChange={(e) => updateFilters("maxPrice", e.target.value)} />
            </div>
            <div className="form-grid">
              <input className="input" type="number" placeholder="Min Year" value={filters.minYear} onChange={(e) => updateFilters("minYear", e.target.value)} />
              <input className="input" type="number" placeholder="Max Year" value={filters.maxYear} onChange={(e) => updateFilters("maxYear", e.target.value)} />
            </div>
            <input className="input" type="number" placeholder="Max Mileage" value={filters.maxMileage} onChange={(e) => updateFilters("maxMileage", e.target.value)} />
            <select className="select" value={filters.sort} onChange={(e) => updateFilters("sort", e.target.value)}>
              <option value="createdAt">Newest</option>
              <option value="priceAsc">Low Price</option>
              <option value="priceDesc">High Price</option>
              <option value="yearDesc">Latest Model</option>
              <option value="mileageAsc">Lowest Mileage</option>
              <option value="popular">Popular</option>
            </select>
            <label className="checkbox-row">
              <input type="checkbox" checked={Boolean(filters.onlyVerified)} onChange={(e) => updateFilters("onlyVerified", e.target.checked)} />
              <span>Verified only</span>
            </label>
          </div>
        </aside>

        <div className="stack">
          <div className="card browse-topbar">
            <div className="card__body">
              <p className="section-title">Browse Used Cars</p>
              <p className="section-subtitle">{listings.length} cars matched your current search.</p>
              <div className="row">
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => {
                    setFilters(defaults);
                    setSearchParams(new URLSearchParams());
                  }}
                >
                  Show all listings
                </button>
              </div>
            </div>
          </div>

          <div className="listing-grid">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
