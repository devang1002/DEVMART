// Smart Color Resolution Utility for Clothes, Phones, Shoes & Electronics

export const COLOR_PRESETS = [
  { name: 'Black', hex: '#111827', border: '#1f2937' },
  { name: 'White', hex: '#ffffff', border: '#cbd5e1' },
  { name: 'Navy Blue', hex: '#1e3a8a', border: '#1e40af' },
  { name: 'Space Grey', hex: '#4b5563', border: '#6b7280' },
  { name: 'Sierra Blue', hex: '#60a5fa', border: '#93c5fd' },
  { name: 'Rose Gold', hex: '#b76e79', border: '#fda4af' },
  { name: 'Crimson Red', hex: '#dc2626', border: '#ef4444' },
  { name: 'Olive Green', hex: '#4d7c0f', border: '#65a30d' },
  { name: 'Beige', hex: '#d4b996', border: '#e2d9cc' },
  { name: 'Silver', hex: '#e2e8f0', border: '#94a3b8' },
  { name: 'Lavender', hex: '#c084fc', border: '#d8b4fe' },
  { name: 'Gold', hex: '#eab308', border: '#facc15' }
];

const COLOR_MAP = {
  'black': '#111827',
  'midnight black': '#090d16',
  'jet black': '#000000',
  'white': '#ffffff',
  'off white': '#f8fafc',
  'ivory': '#fffff0',
  'navy': '#1e3a8a',
  'navy blue': '#1e3a8a',
  'blue': '#2563eb',
  'royal blue': '#1d4ed8',
  'sierra blue': '#60a5fa',
  'sky blue': '#38bdf8',
  'deep purple': '#581c87',
  'purple': '#9333ea',
  'violet': '#7c3aed',
  'lavender': '#c084fc',
  'red': '#ef4444',
  'crimson': '#dc2626',
  'crimson red': '#991b1b',
  'maroon': '#800000',
  'burgundy': '#701a75',
  'green': '#16a34a',
  'forest green': '#166534',
  'emerald': '#059669',
  'olive': '#556b2f',
  'olive green': '#4d7c0f',
  'alpine green': '#2e7d32',
  'mint green': '#86efac',
  'space grey': '#4b5563',
  'space gray': '#4b5563',
  'grey': '#6b7280',
  'gray': '#6b7280',
  'silver': '#e2e8f0',
  'titanium': '#71717a',
  'natural titanium': '#a1a1aa',
  'rose gold': '#b76e79',
  'gold': '#eab308',
  'yellow': '#eab308',
  'mustard': '#ca8a04',
  'pink': '#ec4899',
  'rose': '#f43f5e',
  'coral': '#fb7185',
  'orange': '#f97316',
  'brown': '#78350f',
  'beige': '#d4b996',
  'tan': '#d2b48c',
  'khaki': '#c3b091',
  'teal': '#0d9488',
  'cyan': '#06b6d4',
  'charcoal': '#374151'
};

export const getColorHex = (colorName) => {
  if (!colorName) return '#94a3b8';
  const name = String(colorName).trim();
  
  // Check if string contains a bracketed hex e.g. "Custom (#3b82f6)"
  const hexMatch = name.match(/#([0-9a-fA-F]{3,8})/);
  if (hexMatch) return `#${hexMatch[1]}`;

  if (name.startsWith('#') || name.startsWith('rgb')) return name;
  const lower = name.toLowerCase();
  return COLOR_MAP[lower] || '#64748b';
};

export const isLightColor = (hexOrName) => {
  const hex = getColorHex(hexOrName);
  if (!hex || !hex.startsWith('#')) return false;
  let cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  if (cleanHex.length !== 6) return false;
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  // Perceived luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65;
};

// Map arbitrary hex code to a human-friendly color name
export const getClosestColorName = (hex) => {
  if (!hex || !hex.startsWith('#')) return 'Custom Color';
  let clean = hex.replace('#', '').toLowerCase();
  if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
  if (clean.length !== 6) return hex.toUpperCase();

  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);

  let closestName = hex.toUpperCase();
  let minDistance = Infinity;

  const namedPalettes = [
    { name: 'Black', hex: '#000000' },
    { name: 'Midnight', hex: '#0f172a' },
    { name: 'Charcoal', hex: '#334155' },
    { name: 'Space Grey', hex: '#4b5563' },
    { name: 'Silver', hex: '#cbd5e1' },
    { name: 'White', hex: '#ffffff' },
    { name: 'Crimson Red', hex: '#dc2626' },
    { name: 'Ruby', hex: '#b91c1c' },
    { name: 'Coral', hex: '#fb7185' },
    { name: 'Rose Gold', hex: '#b76e79' },
    { name: 'Pink', hex: '#ec4899' },
    { name: 'Burgundy', hex: '#831843' },
    { name: 'Navy Blue', hex: '#1e3a8a' },
    { name: 'Royal Blue', hex: '#2563eb' },
    { name: 'Sierra Blue', hex: '#60a5fa' },
    { name: 'Sky Blue', hex: '#38bdf8' },
    { name: 'Cyan', hex: '#06b6d4' },
    { name: 'Teal', hex: '#0d9488' },
    { name: 'Emerald Green', hex: '#059669' },
    { name: 'Forest Green', hex: '#166534' },
    { name: 'Olive Green', hex: '#4d7c0f' },
    { name: 'Lime', hex: '#84cc16' },
    { name: 'Gold', hex: '#eab308' },
    { name: 'Amber', hex: '#d97706' },
    { name: 'Orange', hex: '#ea580c' },
    { name: 'Brown', hex: '#78350f' },
    { name: 'Beige', hex: '#d4b996' },
    { name: 'Tan', hex: '#d2b48c' },
    { name: 'Lavender', hex: '#c084fc' },
    { name: 'Purple', hex: '#9333ea' },
    { name: 'Violet', hex: '#7c3aed' }
  ];

  for (const item of namedPalettes) {
    const itemHex = item.hex.replace('#', '');
    const ir = parseInt(itemHex.substring(0, 2), 16);
    const ig = parseInt(itemHex.substring(2, 4), 16);
    const ib = parseInt(itemHex.substring(4, 6), 16);

    const dist = Math.sqrt(
      Math.pow(r - ir, 2) + 
      Math.pow(g - ig, 2) + 
      Math.pow(b - ib, 2)
    );

    if (dist < minDistance) {
      minDistance = dist;
      closestName = item.name;
    }
  }

  // If distance is very large or unique shade, include hex in parenthesis
  if (minDistance > 45) {
    return `${closestName} (${hex.toUpperCase()})`;
  }
  return closestName;
};
