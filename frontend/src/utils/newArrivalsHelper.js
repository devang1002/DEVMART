/**
 * Dynamic New Arrivals Utility
 * Computes whether a product qualifies as a "New Arrival" dynamically based on:
 * 1. Explicit admin/seller flag (product.isNewArrival)
 * 2. Custom Expiry Date (product.newArrivalExpiresAt)
 * 3. Selected Duration (product.newArrivalDuration: 3 days, 7 days, 15 days, 30 days, 60 days)
 * 4. Automated timestamp window (createdAt within duration window)
 */

export const NEW_ARRIVAL_DURATIONS = [
  { id: '3_days', label: '⚡ 3 Days (72-Hour Flash Drop)', days: 3 },
  { id: '7_days', label: '🗓️ 7 Days (1 Week)', days: 7 },
  { id: '15_days', label: '📅 15 Days (2 Weeks)', days: 15 },
  { id: '30_days', label: '⭐ 30 Days (1 Month - Default)', days: 30 },
  { id: '60_days', label: '🌟 60 Days (Seasonal Launch)', days: 60 },
  { id: 'custom', label: '🎯 Custom Expiry Date Range', days: null }
];

export const DURATION_DAYS_MAP = {
  '3_days': 3,
  '7_days': 7,
  '15_days': 15,
  '30_days': 30,
  '60_days': 60
};

export const isProductNewArrival = (product) => {
  if (!product) return false;

  // 1. Explicit disable by Admin or Seller
  if (product.isNewArrival === false || product.isNew === false) {
    return false;
  }

  const now = Date.now();

  // 2. Custom Date Range / Expiration Date set by Admin or Seller
  if (product.newArrivalExpiresAt) {
    const expTime = new Date(product.newArrivalExpiresAt).getTime();
    if (!isNaN(expTime)) {
      return now <= expTime;
    }
  }

  // 3. Duration Window set by Admin or Seller (3 days, 7 days, 15 days, 30 days, 60 days)
  let allowedDays = 30; // default 30 days
  if (product.newArrivalDuration && DURATION_DAYS_MAP[product.newArrivalDuration]) {
    allowedDays = DURATION_DAYS_MAP[product.newArrivalDuration];
  } else if (typeof product.newArrivalDuration === 'number') {
    allowedDays = product.newArrivalDuration;
  }

  // Calculate dynamic days elapsed since creation
  if (product.createdAt) {
    const createdTime = new Date(product.createdAt).getTime();
    if (!isNaN(createdTime)) {
      const diffMs = now - createdTime;
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= allowedDays;
    }
  }

  // 4. If explicitly marked as true and within active lifespan
  if (product.isNewArrival === true || product.isNew === true) {
    return true;
  }

  // 5. Check Release Tags
  if (product.tags && Array.isArray(product.tags)) {
    const hasNewTag = product.tags.some(t => {
      const lower = String(t).toLowerCase();
      return lower === 'new' || lower === 'new arrival' || lower === 'new-arrival' || lower === 'fresh drop';
    });
    if (hasNewTag) return true;
  }

  return false;
};

export const getDaysRemainingAsNew = (product) => {
  if (!product) return null;
  const now = Date.now();

  if (product.newArrivalExpiresAt) {
    const expTime = new Date(product.newArrivalExpiresAt).getTime();
    if (!isNaN(expTime)) {
      return Math.max(0, Math.ceil((expTime - now) / (1000 * 60 * 60 * 24)));
    }
  }

  if (product.createdAt) {
    const createdTime = new Date(product.createdAt).getTime();
    if (!isNaN(createdTime)) {
      let allowedDays = 30;
      if (product.newArrivalDuration && DURATION_DAYS_MAP[product.newArrivalDuration]) {
        allowedDays = DURATION_DAYS_MAP[product.newArrivalDuration];
      }
      const diffDays = (now - createdTime) / (1000 * 60 * 60 * 24);
      return Math.max(0, Math.ceil(allowedDays - diffDays));
    }
  }

  return null;
};
