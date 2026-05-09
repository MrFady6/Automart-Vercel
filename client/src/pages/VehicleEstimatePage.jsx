import { useState } from "react";
import toast from "react-hot-toast";
import { aiApi } from "../api/services";

const initialForm = {
  brand: "Toyota",
  model: "Corolla",
  year: new Date().getFullYear() - 2,
  mileage: 35000,
  city: "Lahore",
  bodyType: "Sedan",
  transmission: "Automatic",
  fuel: "Petrol",
  condition: "good",
  features: "Airbags, Back Camera, Alloy Wheels",
};

export default function VehicleEstimatePage() {
  const [form, setForm] = useState(initialForm);
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        year: Number(form.year),
        mileage: Number(form.mileage),
        features: String(form.features)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };
      const { data } = await aiApi.estimatePrice(payload);
      setEstimate(data.estimate);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to calculate estimate");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section">
      <div className="container estimate-layout">
        <div className="card">
          <div className="card__body stack">
            <div>
              <p className="section-title">AI Vehicle Cost Calculator</p>
              <p className="section-subtitle">Enter your vehicle specification and get a market-based estimated value.</p>
            </div>
            <form className="form-grid" onSubmit={submit}>
              <select className="select" value={form.brand} onChange={(e) => setField("brand", e.target.value)}>
                {["Toyota", "Honda", "Suzuki", "Hyundai", "Kia", "Changan", "MG", "Haval"].map((brand) => (
                  <option key={brand}>{brand}</option>
                ))}
              </select>
              <input className="input" value={form.model} onChange={(e) => setField("model", e.target.value)} placeholder="Model" />
              <input className="input" type="number" value={form.year} onChange={(e) => setField("year", e.target.value)} placeholder="Year" />
              <input className="input" type="number" value={form.mileage} onChange={(e) => setField("mileage", e.target.value)} placeholder="Mileage" />
              <input className="input" value={form.city} onChange={(e) => setField("city", e.target.value)} placeholder="City" />
              <select className="select" value={form.bodyType} onChange={(e) => setField("bodyType", e.target.value)}>
                {["Sedan", "SUV", "Hatchback", "Crossover", "MPV"].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select className="select" value={form.transmission} onChange={(e) => setField("transmission", e.target.value)}>
                <option>Automatic</option>
                <option>Manual</option>
              </select>
              <select className="select" value={form.fuel} onChange={(e) => setField("fuel", e.target.value)}>
                <option>Petrol</option>
                <option>Hybrid</option>
                <option>Electric</option>
                <option>Diesel</option>
              </select>
              <select className="select" value={form.condition} onChange={(e) => setField("condition", e.target.value)}>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="rough">Rough</option>
              </select>
              <input className="input full-span" value={form.features} onChange={(e) => setField("features", e.target.value)} placeholder="Features separated by comma" />
              <button className="btn btn--primary full-span" type="submit" disabled={loading}>
                {loading ? "Calculating..." : "Calculate Estimated Cost"}
              </button>
            </form>
          </div>
        </div>

        <div className="card estimate-result">
          <div className="card__body stack">
            <p className="section-title">Estimated Market Value</p>
            {estimate ? (
              <>
                <p className="estimate-price">PKR {Number(estimate.price).toLocaleString()}</p>
                <div className="estimate-range">
                  <span>Low: PKR {Number(estimate.min).toLocaleString()}</span>
                  <span>High: PKR {Number(estimate.max).toLocaleString()}</span>
                </div>
                <p className="small muted">Confidence: {estimate.confidence} based on {estimate.comparableCount} marketplace matches.</p>
                <div className="stack">
                  {estimate.explanation.map((item) => (
                    <div className="estimate-note" key={item}>{item}</div>
                  ))}
                </div>
              </>
            ) : (
              <p className="muted">Your estimate will appear here after calculation.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
