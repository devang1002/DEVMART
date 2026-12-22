// Category-Specific Dynamic Specifications Configuration
// Provides distinct, industry-accurate specifications for each marketplace category

export const CATEGORY_SPEC_FIELDS = {
  electronics: [
    { key: 'modelSeries', label: 'Model / Series', placeholder: 'e.g. Pro Soundbar 2026, Series 9, Studio ANC' },
    { key: 'connectivity', label: 'Connectivity / Interface', placeholder: 'e.g. Bluetooth 5.3, Wi-Fi 6, USB-C, Optical, HDMI ARC' },
    { key: 'batteryPower', label: 'Battery Life / Power Output', placeholder: 'e.g. 30 Hours Playtime, 120W RMS Peak, 5000 mAh' },
    { key: 'displayAudio', label: 'Audio / Display Specs', placeholder: 'e.g. Dolby Atmos 5.1, 40mm Neodymium Drivers, OLED 120Hz' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India, Japan, Taiwan, USA' },
    { key: 'warranty', label: 'Warranty / Guarantee', placeholder: 'e.g. 1 Year Brand Comprehensive Replacement Warranty' }
  ],
  'home-audio': [
    { key: 'modelSeries', label: 'Model / Series', placeholder: 'e.g. Cinema Subwoofer Pro, Home Theater 5.1' },
    { key: 'connectivity', label: 'Connectivity / Ports', placeholder: 'e.g. Bluetooth 5.2, Optical Input, AUX 3.5mm, USB' },
    { key: 'batteryPower', label: 'Power Output (RMS)', placeholder: 'e.g. 160 Watts RMS Bass Output' },
    { key: 'displayAudio', label: 'Surround Sound Technology', placeholder: 'e.g. Dolby Digital Plus, 3D Spatial Audio' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India, Japan, Germany' },
    { key: 'warranty', label: 'Warranty / Guarantee', placeholder: 'e.g. 1 Year Manufacturer Warranty' }
  ],
  fashion: [
    { key: 'fabric', label: 'Fabric / Material', placeholder: 'e.g. Pure Cotton, Chiffon, Georgette, Silk, Denim' },
    { key: 'fit', label: 'Fit / Form Factor', placeholder: 'e.g. Regular Fit, Slim Tailored, Traditional Flare, Relaxed' },
    { key: 'pattern', label: 'Pattern / Design', placeholder: 'e.g. Bandhani, Embroidered, Solid Classic, Floral Printed' },
    { key: 'washCare', label: 'Wash Care / Maintenance', placeholder: 'e.g. Dry Clean Only, Machine Wash Cold' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India' },
    { key: 'warranty', label: 'Warranty / Guarantee', placeholder: 'e.g. 100% Genuine Brand Quality Guarantee' }
  ],
  footwear: [
    { key: 'fabric', label: 'Upper Material', placeholder: 'e.g. Breathable Engineered Mesh, Genuine Suede, Leather' },
    { key: 'fit', label: 'Sole & Cushioning', placeholder: 'e.g. Cushioned EVA Midsole, Anti-Skid Rubber Traction' },
    { key: 'pattern', label: 'Closure / Fastening', placeholder: 'e.g. Lace-Up, Slip-On, Ankle Strap' },
    { key: 'washCare', label: 'Toe Shape & Style', placeholder: 'e.g. Round Toe Low-Top Athletic' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India, Vietnam, Indonesia' },
    { key: 'warranty', label: 'Warranty / Guarantee', placeholder: 'e.g. 6 Months Brand Replacement Warranty' }
  ],
  accessories: [
    { key: 'fabric', label: 'Material / Case Build', placeholder: 'e.g. 316L Stainless Steel, Genuine Leather, Aerospace Alloy' },
    { key: 'fit', label: 'Movement / Mechanism', placeholder: 'e.g. Japanese Quartz Multi-Function Chronograph' },
    { key: 'pattern', label: 'Water Resistance / Protection', placeholder: 'e.g. 5 ATM (50m) Water Resistant, UV400 Protection' },
    { key: 'washCare', label: 'Care Instructions', placeholder: 'e.g. Wipe with dry microfiber cloth, avoid chemicals' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India, Switzerland, Japan' },
    { key: 'warranty', label: 'Warranty / Guarantee', placeholder: 'e.g. 2 Years International Brand Warranty' }
  ],
  beauty: [
    { key: 'fabric', label: 'Key Ingredients', placeholder: 'e.g. 10% Niacinamide, Hyaluronic Acid, Vitamin C' },
    { key: 'fit', label: 'Skin / Hair Type', placeholder: 'e.g. All Skin Types, Sensitive, Acne-Prone, Normal' },
    { key: 'pattern', label: 'Formulation & Texture', placeholder: 'e.g. Lightweight Water-Base Serum, Non-Comedogenic' },
    { key: 'washCare', label: 'Application & Routine', placeholder: 'e.g. Apply 3-4 drops AM/PM before moisturizer' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India, France, South Korea' },
    { key: 'warranty', label: 'Shelf Life / Expiry', placeholder: 'e.g. 24 Months from MFD' }
  ],
  sports: [
    { key: 'fabric', label: 'Equipment / Fabric Material', placeholder: 'e.g. High-Density Rubber, Dry-Fit Polyester, Cast Iron' },
    { key: 'fit', label: 'Form / Size Profile', placeholder: 'e.g. Ergonomic Grip, Standard Olympic Spec' },
    { key: 'pattern', label: 'Resistance / Weight Class', placeholder: 'e.g. 20 kg Set, Heavy Tension (30-50 lbs)' },
    { key: 'washCare', label: 'Maintenance / Safety', placeholder: 'e.g. Wipe dry after intense workouts, store in shade' },
    { key: 'countryOfOrigin', label: 'Country of Origin', placeholder: 'e.g. India' },
    { key: 'warranty', label: 'Warranty / Guarantee', placeholder: 'e.g. 1 Year Manufacturer Replacement Warranty' }
  ]
};

export const getCategorySpecFields = (category) => {
  const normCat = (category || 'fashion').toLowerCase().trim();

  // Direct match
  if (CATEGORY_SPEC_FIELDS[normCat]) {
    return CATEGORY_SPEC_FIELDS[normCat];
  }

  // Keyword / Subcategory smart matching
  if (normCat.includes('audio') || normCat.includes('sound') || normCat.includes('speaker') || normCat.includes('headphone') || normCat.includes('earphone') || normCat.includes('theater')) {
    return CATEGORY_SPEC_FIELDS['home-audio'] || CATEGORY_SPEC_FIELDS.electronics;
  }
  if (normCat.includes('electron') || normCat.includes('phone') || normCat.includes('mobile') || normCat.includes('gadget') || normCat.includes('laptop') || normCat.includes('tv') || normCat.includes('tech') || normCat.includes('appliance')) {
    return CATEGORY_SPEC_FIELDS.electronics;
  }
  if (normCat.includes('foot') || normCat.includes('shoe') || normCat.includes('sneaker') || normCat.includes('sandal') || normCat.includes('boot') || normCat.includes('heel')) {
    return CATEGORY_SPEC_FIELDS.footwear;
  }
  if (normCat.includes('beauty') || normCat.includes('skin') || normCat.includes('hair') || normCat.includes('makeup') || normCat.includes('cosmetic') || normCat.includes('fragrance') || normCat.includes('serum')) {
    return CATEGORY_SPEC_FIELDS.beauty;
  }
  if (normCat.includes('access') || normCat.includes('watch') || normCat.includes('jewel') || normCat.includes('bag') || normCat.includes('wallet') || normCat.includes('glass')) {
    return CATEGORY_SPEC_FIELDS.accessories;
  }
  if (normCat.includes('sport') || normCat.includes('fitness') || normCat.includes('gym') || normCat.includes('workout') || normCat.includes('yoga')) {
    return CATEGORY_SPEC_FIELDS.sports;
  }

  return CATEGORY_SPEC_FIELDS.fashion;
};
