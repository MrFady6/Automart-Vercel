import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { listingApi, uploadApi } from "../api/services";

const assetBaseUrl = import.meta.env.VITE_SOCKET_URL || (import.meta.env.PROD ? window.location.origin : "http://localhost:5001");

const initialState = {
  brand: "Toyota",
  model: "",
  variant: "",
  year: 2021,
  price: "",
  city: "Lahore",
  registeredIn: "Lahore",
  mileage: "",
  fuel: "Petrol",
  transmission: "Automatic",
  engine: "",
  color: "White",
  bodyType: "Sedan",
  description: "",
  features: "ABS, Airbags, Back Camera",
  images: "",
  videoUrl: "",
  engineNo: "",
  chassisNo: "",
  cnicImage: "",
  numberPlateImage: "",
  vehicleBookImage: "",
  status: "active",
};

export default function ListingFormModal({
  open,
  onClose,
  listing,
  options,
  onSaved,
  allowStatus = true,
}) {
  const [form, setForm] = useState(initialState);
  const [files, setFiles] = useState([]);
  const [cnicFile, setCnicFile] = useState(null);
  const [numberPlateFile, setNumberPlateFile] = useState(null);
  const [vehicleBookFile, setVehicleBookFile] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!listing) {
      setForm(initialState);
      setFiles([]);
      setCnicFile(null);
      setNumberPlateFile(null);
      setVehicleBookFile(null);
      return;
    }

    setForm({
      brand: listing.brand || "Toyota",
      model: listing.model || "",
      variant: listing.variant || "",
      year: listing.year || 2021,
      price: listing.price || "",
      city: listing.city || "Lahore",
      registeredIn: listing.registeredIn || "Lahore",
      mileage: listing.mileage || "",
      fuel: listing.fuel || "Petrol",
      transmission: listing.transmission || "Automatic",
      engine: listing.engine || "",
      color: listing.color || "White",
      bodyType: listing.bodyType || "Sedan",
      description: listing.description || "",
      features: (listing.features || []).join(", "),
      images: (listing.images || []).join("\n"),
      videoUrl: listing.videoUrl || "",
      engineNo: listing.engineNo || "",
      chassisNo: listing.chassisNo || "",
      cnicImage: listing.verificationDocs?.cnicImage || "",
      numberPlateImage: listing.verificationDocs?.numberPlateImage || "",
      vehicleBookImage: listing.verificationDocs?.vehicleBookImage || "",
      status: listing.status || "active",
    });
    setFiles([]);
    setCnicFile(null);
    setNumberPlateFile(null);
    setVehicleBookFile(null);
  }, [listing]);

  if (!open) return null;

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      let uploadedUrls = [];
      let cnicDocUrl = form.cnicImage || "";
      let plateDocUrl = form.numberPlateImage || "";
      let bookDocUrl = form.vehicleBookImage || "";
      if (files.length) {
        const data = new FormData();
        files.forEach((file) => data.append("images", file));
        const response = await uploadApi.uploadImages(data);
        uploadedUrls = response.data.urls.map(
          (url) => (url.startsWith("data:") || url.startsWith("http") ? url : `${assetBaseUrl}${url}`)
        );
      }

      const uploadSingleDoc = async (file) => {
        if (!file) return "";
        const data = new FormData();
        data.append("images", file);
        const response = await uploadApi.uploadImages(data);
        const url = response.data.urls?.[0];
        return url ? (url.startsWith("data:") || url.startsWith("http") ? url : `${assetBaseUrl}${url}`) : "";
      };

      cnicDocUrl = (await uploadSingleDoc(cnicFile)) || cnicDocUrl;
      plateDocUrl = (await uploadSingleDoc(numberPlateFile)) || plateDocUrl;
      bookDocUrl = (await uploadSingleDoc(vehicleBookFile)) || bookDocUrl;

      const payload = {
        ...form,
        title: `${form.year} ${form.brand} ${form.model} ${form.variant}`.trim(),
        year: Number(form.year),
        price: Number(form.price),
        mileage: Number(form.mileage),
        features: String(form.features)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        images: [
          ...String(form.images)
            .split(/\n|,/)
            .map((item) => item.trim())
            .filter(Boolean),
          ...uploadedUrls,
        ],
        verificationDocs: {
          cnicImage: cnicDocUrl,
          numberPlateImage: plateDocUrl,
          vehicleBookImage: bookDocUrl,
        },
      };

      if (listing?.id) {
        await listingApi.update(listing.id, payload);
      } else {
        await listingApi.create(payload);
      }

      toast.success(listing?.id ? "Listing updated" : "Listing created");
      onSaved?.();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save listing");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-shell">
      <div className="modal-shell__backdrop" onClick={onClose} />
      <div className="modal-shell__panel card">
        <div className="card__body">
          <div className="spread">
            <div>
              <p className="card__title">{listing ? "Edit Listing" : "Create Listing"}</p>
              <p className="card__sub">Professional seller form with upload support and verification numbers.</p>
            </div>
            <button className="icon-btn" type="button" onClick={onClose}>
              X
            </button>
          </div>

          <div className="divider" />

          <form className="stack form-grid" onSubmit={submit}>
            <select className="select" value={form.brand} onChange={(e) => setField("brand", e.target.value)}>
              {options.brands?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <input className="input" placeholder="Model" value={form.model} onChange={(e) => setField("model", e.target.value)} required />
            <input className="input" placeholder="Variant" value={form.variant} onChange={(e) => setField("variant", e.target.value)} />
            <input className="input" placeholder="Year" type="number" value={form.year} onChange={(e) => setField("year", e.target.value)} required />
            <input className="input" placeholder="Price" type="number" value={form.price} onChange={(e) => setField("price", e.target.value)} required />
            <select className="select" value={form.city} onChange={(e) => setField("city", e.target.value)}>
              {options.cities?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <select className="select" value={form.registeredIn} onChange={(e) => setField("registeredIn", e.target.value)}>
              {options.cities?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <input className="input" placeholder="Mileage" type="number" value={form.mileage} onChange={(e) => setField("mileage", e.target.value)} required />
            <input className="input" placeholder="Engine" value={form.engine} onChange={(e) => setField("engine", e.target.value)} required />
            <select className="select" value={form.fuel} onChange={(e) => setField("fuel", e.target.value)}>
              {options.fuels?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <select className="select" value={form.transmission} onChange={(e) => setField("transmission", e.target.value)}>
              {options.transmissions?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <select className="select" value={form.bodyType} onChange={(e) => setField("bodyType", e.target.value)}>
              {options.bodyTypes?.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <input className="input" placeholder="Color" value={form.color} onChange={(e) => setField("color", e.target.value)} required />
            <input className="input" placeholder="Engine No" value={form.engineNo} onChange={(e) => setField("engineNo", e.target.value)} required />
            <input className="input" placeholder="Chassis No" value={form.chassisNo} onChange={(e) => setField("chassisNo", e.target.value)} required />
            <div className="verification-block full-span">
              <strong>Seller verification documents</strong>
              <span>Upload CNIC, number plate, and vehicle copy images before submitting.</span>
            </div>
            <input
              className="input full-span"
              placeholder="Seller CNIC image URL"
              value={form.cnicImage}
              onChange={(e) => setField("cnicImage", e.target.value)}
            />
            <input
              className="input full-span"
              placeholder="Car number plate image URL"
              value={form.numberPlateImage}
              onChange={(e) => setField("numberPlateImage", e.target.value)}
            />
            <input
              className="input full-span"
              placeholder="Vehicle book/copy image URL"
              value={form.vehicleBookImage}
              onChange={(e) => setField("vehicleBookImage", e.target.value)}
            />
            <input className="input full-span" placeholder="YouTube video URL" value={form.videoUrl} onChange={(e) => setField("videoUrl", e.target.value)} />
            <textarea className="textarea full-span" placeholder="Feature list separated by commas" value={form.features} onChange={(e) => setField("features", e.target.value)} />
            <textarea className="textarea full-span" placeholder="Image URLs separated by new line or comma" value={form.images} onChange={(e) => setField("images", e.target.value)} />
            <textarea className="textarea full-span" placeholder="Description" value={form.description} onChange={(e) => setField("description", e.target.value)} />
            <label className="file-field full-span">
              <span>Listing photos</span>
              <input className="input" type="file" multiple accept="image/*" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
            </label>
            <label className="file-field full-span">
              <span>Seller CNIC picture</span>
              <input className="input" type="file" accept="image/*" onChange={(e) => setCnicFile(e.target.files?.[0] || null)} />
            </label>
            <label className="file-field full-span">
              <span>Car number plate picture</span>
              <input className="input" type="file" accept="image/*" onChange={(e) => setNumberPlateFile(e.target.files?.[0] || null)} />
            </label>
            <label className="file-field full-span">
              <span>Vehicle copy/book picture</span>
              <input className="input" type="file" accept="image/*" onChange={(e) => setVehicleBookFile(e.target.files?.[0] || null)} />
            </label>
            {allowStatus ? (
              <select className="select full-span" value={form.status} onChange={(e) => setField("status", e.target.value)}>
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="sold">Sold</option>
                <option value="disabled">Disabled</option>
              </select>
            ) : null}

            <div className="row full-span">
              <button className="btn btn--secondary" type="button" onClick={onClose}>
                Cancel
              </button>
              <button className="btn btn--primary" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Listing"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
