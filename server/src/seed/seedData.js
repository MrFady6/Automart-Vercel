const { BRANDS, CITIES } = require("../config/constants");

const sampleUsers = [
  {
    name: "AutoMart Admin",
    email: "admin@automart.pk",
    password: "admin123",
    role: "admin",
    city: "Lahore",
  },
  {
    name: "Toyota Garden Motors",
    email: "seller@automart.pk",
    password: "seller123",
    role: "seller",
    city: "Lahore",
    phone: "+92 300 1112233",
  },
  {
    name: "Capital Auto Hub",
    email: "cityauto@automart.pk",
    password: "seller123",
    role: "seller",
    city: "Islamabad",
    phone: "+92 301 4445566",
  },
  {
    name: "Demo Buyer",
    email: "buyer@automart.pk",
    password: "buyer123",
    role: "buyer",
    city: "Karachi",
  },
];

const imageSets = [
  [
    "https://images.unsplash.com/photo-1493238792000-8113da705763?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80",
  ],
  [
    "https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80",
  ],
  [
    "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1469285994282-454ceb49e63f?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1542282088-fe8426682b8f?auto=format&fit=crop&w=1200&q=80",
  ],
];

const listingCatalog = [
  { brand: "Toyota", model: "Corolla", variant: "Altis X CVT-i 1.8", engine: "1798 cc", bodyType: "Sedan", priceMin: 5500000, priceMax: 7000000, sourceName: "Toyota Indus Pakistan", sourceUrl: "https://toyota-indus.com/corolla/" },
  { brand: "Toyota", model: "Yaris", variant: "ATIV X CVT 1.5", engine: "1496 cc", bodyType: "Sedan", priceMin: 4300000, priceMax: 5600000, sourceName: "Toyota Indus Pakistan", sourceUrl: "https://toyota-indus.com/yaris/" },
  { brand: "Honda", model: "Civic", variant: "Oriel 1.5L CVT", engine: "1498 cc Turbo", bodyType: "Sedan", priceMin: 7600000, priceMax: 9500000, sourceName: "Honda Atlas Pakistan", sourceUrl: "https://www.honda.com.pk/vehicles/civic" },
  { brand: "Honda", model: "City", variant: "Aspire 1.5 CVT", engine: "1497 cc", bodyType: "Sedan", priceMin: 4200000, priceMax: 5800000, sourceName: "Honda Atlas Pakistan", sourceUrl: "https://www.honda.com.pk/vehicles/city" },
  { brand: "Suzuki", model: "Alto", variant: "VXL AGS", engine: "658 cc", bodyType: "Hatchback", priceMin: 2500000, priceMax: 3400000, sourceName: "Pak Suzuki", sourceUrl: "https://www.suzukipakistan.com/our-products/cars/alto/" },
  { brand: "Suzuki", model: "Cultus", variant: "AGS", engine: "998 cc", bodyType: "Hatchback", priceMin: 3200000, priceMax: 4200000, sourceName: "Pak Suzuki", sourceUrl: "https://www.suzukipakistan.com/our-products/cars/cultus/" },
  { brand: "Suzuki", model: "Swift", variant: "GLX CVT", engine: "1197 cc", bodyType: "Hatchback", priceMin: 4300000, priceMax: 5700000, sourceName: "Pak Suzuki", sourceUrl: "https://www.suzukipakistan.com/our-products/cars/swift/" },
  { brand: "Kia", model: "Sportage", variant: "L FWD", engine: "1999 cc", bodyType: "SUV", priceMin: 10000000, priceMax: 12500000, sourceName: "Kia Lucky Motors Pakistan", sourceUrl: "https://www.kia-luckymotorcorp.com/product/sportage-l/" },
  { brand: "Hyundai", model: "Tucson", variant: "GLS Sport", engine: "1999 cc", bodyType: "SUV", priceMin: 9500000, priceMax: 12000000, sourceName: "Hyundai Nishat", sourceUrl: "https://hyundai-nishat.com/tucson/" },
  { brand: "Changan", model: "Alsvin", variant: "Lumiere", engine: "1480 cc", bodyType: "Sedan", priceMin: 4200000, priceMax: 5200000, sourceName: "Changan Pakistan", sourceUrl: "https://changan.com.pk/alsvin/" },
  { brand: "MG", model: "HS", variant: "Essence", engine: "1490 cc Turbo", bodyType: "SUV", priceMin: 8300000, priceMax: 9800000, sourceName: "MG Pakistan", sourceUrl: "https://www.mg.com/pk/" },
  { brand: "Haval", model: "Jolion", variant: "1.5T", engine: "1497 cc Turbo", bodyType: "SUV", priceMin: 8500000, priceMax: 9900000, sourceName: "Haval Pakistan", sourceUrl: "https://www.haval.pk/" },
];

const modelMedia = {
  Corolla: {
    images: [
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1550355291-bbee04a92027?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1619767886558-efdc7b9e9d3b?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=bq2cJxgGbz4",
  },
  Yaris: {
    images: [
      "https://images.unsplash.com/photo-1609521263047-f8f205293f24?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1613214149922-f1809c99b414?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=sx5lQJjv7mQ",
  },
  Civic: {
    images: [
      "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1612825173281-9a193378527e?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=zYj-2cGmQOQ",
  },
  City: {
    images: [
      "https://images.unsplash.com/photo-1556800572-1b8aeef2c54f?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=MdMtzX9iSQc",
  },
  Alto: {
    images: [
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1543796076-cd5a6d1c7d8f?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=0VZqG5ZqYkQ",
  },
  Cultus: {
    images: [
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1532581140115-3e355d1ed1de?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=6t9E3f0xJ3k",
  },
  Swift: {
    images: [
      "https://images.unsplash.com/photo-1617531653520-4893f7a5a5b4?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1617469767053-d3b523a0b982?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1583267746897-2cf415887172?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=6px5d9S5l3M",
  },
  Sportage: {
    images: [
      "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1609520505218-7423919f7f0a?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=h9KfIlv0qgE",
  },
  Tucson: {
    images: [
      "https://images.unsplash.com/photo-1550355291-bbee04a92027?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=f3TAr7cQZpY",
  },
  Alsvin: {
    images: [
      "https://images.unsplash.com/photo-1571607388263-1044f9ea01dd?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1584345604476-8ec5f452d1f2?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=JpFJqj8QJ9g",
  },
  HS: {
    images: [
      "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1597007030739-6d2e78dd6f05?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=Ub4rM8b8fX8",
  },
  Jolion: {
    images: [
      "https://images.unsplash.com/photo-1549925862-9909d8d5f2d0?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1611016186353-9af58c69a533?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1400&q=80",
    ],
    videoUrl: "https://www.youtube.com/watch?v=OWrAqQfWJLE",
  },
};

const colors = ["White", "Black", "Silver", "Grey", "Blue", "Red"];
const featuresPool = [
  "Airbags",
  "ABS",
  "Rear Camera",
  "Parking Sensors",
  "Cruise Control",
  "Push Start",
  "Alloy Wheels",
  "Android Auto",
  "Apple CarPlay",
  "Traction Control",
  "Sunroof",
  "Lane Assist",
];

function hash(index, min, max) {
  const span = max - min + 1;
  return min + ((index * 9301 + 49297) % span);
}

function generateSampleListings(total = 500) {
  const rows = [];

  for (let i = 0; i < total; i += 1) {
    const item = listingCatalog[i % listingCatalog.length];
    const city = CITIES[i % CITIES.length];
    const year = hash(i, 2018, 2025);
    const price = hash(i + 11, item.priceMin, item.priceMax);
    const mileage = hash(i + 29, 3000, 95000);
    const color = colors[i % colors.length];
    const media = modelMedia[item.model] || modelMedia.Corolla;
    const featureStart = i % (featuresPool.length - 5);
    const features = featuresPool.slice(featureStart, featureStart + 5);
    const suffix = String(i + 1).padStart(4, "0");

    rows.push({
      title: `${item.brand} ${item.model} ${item.variant} ${year}`,
      brand: item.brand,
      model: item.model,
      variant: item.variant,
      year,
      price,
      city,
      registeredIn: city,
      mileage,
      fuel: "Petrol",
      transmission: item.bodyType === "SUV" || item.variant.includes("CVT") || item.variant.includes("AGS") ? "Automatic" : "Manual",
      engine: item.engine,
      color,
      bodyType: item.bodyType,
      features,
      images: media.images,
      videoUrl: media.videoUrl,
      engineNo: `ENG-${item.brand.slice(0, 3).toUpperCase()}-${suffix}`,
      chassisNo: `CHS-${item.brand.slice(0, 3).toUpperCase()}-${suffix}`,
      verified: i % 3 !== 0,
      status: "active",
      description: `${item.brand} ${item.model} ${item.variant} available in ${city}. Well-maintained vehicle with complete documents and market-competitive pricing.`,
      sourceName: item.sourceName,
      sourceUrl: item.sourceUrl,
    });
  }

  return rows;
}

const sampleListings = generateSampleListings(500);

module.exports = { sampleUsers, sampleListings, BRANDS, CITIES };
