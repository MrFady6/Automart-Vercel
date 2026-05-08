import { useMemo, useState } from "react";

const initial = {
  brand: "Toyota",
  year: 2020,
  mileage: 30000,
  engineCc: 1300,
  condition: "good",
  fuel: "Petrol",
  transmission: "Automatic",
};

export default function CostEstimatorPage() {
  const [form, setForm] = useState(initial);

  const estimate = useMemo(() => {
    const base = 2200000;
    const agePenalty = Math.max(0, (new Date().getFullYear() - Number(form.year)) * 85000);
    const mileagePenalty = Math.round(Number(form.mileage) * 8);
    const engineAdj = Math.round((Number(form.engineCc) - 1000) * 1500);
    const conditionFactor = form.condition === "excellent" ? 1.12 : form.condition === "fair" ? 0.88 : 1;
    const fuelAdj = form.fuel === "Hybrid" ? 350000 : form.fuel === "Electric" ? 550000 : 0;
    const transmissionAdj = form.transmission === "Automatic" ? 120000 : 0;
    const raw = (base - agePenalty - mileagePenalty + engineAdj + fuelAdj + transmissionAdj) * conditionFactor;
    return Math.max(600000, Math.round(raw));
  }, [form]);

  return (
    <section className="section">
      <div className="container">
        <div className="card">
          <div className="card__body stack">
            <div>
              <p className="section-title">Vehicle Cost Estimator</p>
              <p className="section-subtitle">Add specifications and get an estimated market cost.</p>
            </div>
            <form className="form-grid">
              <select className="select" value={form.brand} onChange={(e) => setForm((c) => ({ ...c, brand: e.target.value }))}>
                <option>Toyota</option>
                <option>Honda</option>
                <option>Suzuki</option>
                <option>Hyundai</option>
                <option>Kia</option>
              </select>
              <input className="input" type="number" value={form.year} onChange={(e) => setForm((c) => ({ ...c, year: e.target.value }))} placeholder="Model Year" />
              <input className="input" type="number" value={form.mileage} onChange={(e) => setForm((c) => ({ ...c, mileage: e.target.value }))} placeholder="Mileage (km)" />
              <input className="input" type="number" value={form.engineCc} onChange={(e) => setForm((c) => ({ ...c, engineCc: e.target.value }))} placeholder="Engine (cc)" />
              <select className="select" value={form.condition} onChange={(e) => setForm((c) => ({ ...c, condition: e.target.value }))}>
                <option value="excellent">Excellent</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
              </select>
              <select className="select" value={form.fuel} onChange={(e) => setForm((c) => ({ ...c, fuel: e.target.value }))}>
                <option>Petrol</option>
                <option>Hybrid</option>
                <option>Electric</option>
                <option>Diesel</option>
              </select>
              <select className="select full-span" value={form.transmission} onChange={(e) => setForm((c) => ({ ...c, transmission: e.target.value }))}>
                <option>Automatic</option>
                <option>Manual</option>
              </select>
            </form>

            <div className="card">
              <div className="card__body">
                <p className="card__sub">Estimated market cost</p>
                <p className="metric">PKR {estimate.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
