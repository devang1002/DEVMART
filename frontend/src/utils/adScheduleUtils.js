/**
 * Advertisement & Hero Banner Schedule and Expiration Utilities
 * Ensures expired banners are automatically excluded from customer storefront,
 * accurate countdown timers are rendered, and admin dashboard clearly labels
 * expired/scheduled/live statuses.
 */

/**
 * Robustly parses a date and time string into a valid Date object.
 * Handles ISO strings ("2026-10-04T18:29:59.999Z"), date-only strings ("2026-10-04"),
 * and combines with custom time if applicable.
 */
export const parseDateTime = (dateVal, timeVal, defaultTime = '00:00') => {
  if (!dateVal) return null;
  try {
    if (typeof dateVal === 'string' && !dateVal.includes('T')) {
      const parts = dateVal.split('-').map(Number);
      if (parts.length === 3) {
        const [year, month, day] = parts;
        const [h, m] = (timeVal || defaultTime).split(':').map(Number);
        return new Date(year, month - 1, day, Number(h) || 0, Number(m) || 0, defaultTime === '23:59' ? 59 : 0, defaultTime === '23:59' ? 999 : 0);
      }
    }
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return null;
    return d;
  } catch (e) {
    return null;
  }
};

/**
 * Returns the exact scheduled start Date for an advertisement banner.
 */
export const getAdStartDateTime = (ad) => {
  if (!ad || !ad.startDate) return null;
  return parseDateTime(ad.startDate, ad.startTime, '00:00');
};

/**
 * Returns the exact scheduled end Date for an advertisement banner.
 */
export const getAdEndDateTime = (ad) => {
  if (!ad || !ad.endDate) return null;
  return parseDateTime(ad.endDate, ad.endTime, '23:59');
};

/**
 * Returns true if the advertisement's scheduled end date/time has passed.
 */
export const isAdExpired = (ad) => {
  const end = getAdEndDateTime(ad);
  if (!end) return false;
  return end.getTime() <= Date.now();
};

/**
 * Returns true if the advertisement is scheduled to start in the future.
 */
export const isAdUpcoming = (ad) => {
  const start = getAdStartDateTime(ad);
  if (!start) return false;
  return start.getTime() > Date.now();
};

/**
 * Returns true only if the advertisement is currently LIVE for customers:
 * - not manually disabled (active !== false)
 * - approved status
 * - start date has arrived (not upcoming)
 * - end date has not passed (not expired)
 */
export const isAdLive = (ad) => {
  if (!ad) return false;
  if (ad.active === false || ad.active === 'false') return false;
  if (ad.status && ad.status !== 'APPROVED') return false;
  if (isAdExpired(ad)) return false;
  if (isAdUpcoming(ad)) return false;
  return true;
};

/**
 * Returns detailed visual status info for Admin and Seller dashboards.
 */
export const getAdStatusInfo = (ad) => {
  if (!ad) return { label: 'UNKNOWN', bg: '#f1f5f9', color: '#64748b' };
  
  if (ad.status === 'PENDING_APPROVAL') {
    return { 
      label: '⏳ PENDING APPROVAL', 
      bg: '#fef3c7', 
      color: '#b45309',
      border: '1px solid #fde68a',
      isPending: true 
    };
  }
  if (ad.status === 'REJECTED') {
    return { 
      label: '✕ REJECTED', 
      bg: '#fee2e2', 
      color: '#b91c1c',
      border: '1px solid #fecaca',
      isRejected: true 
    };
  }
  if (isAdExpired(ad)) {
    return { 
      label: '⚠️ EXPIRED (DATE ENDED)', 
      bg: '#fee2e2', 
      color: '#dc2626',
      border: '1px solid #fca5a5',
      isExpired: true,
      autoDisabled: true 
    };
  }
  if (ad.active === false || ad.active === 'false') {
    return { 
      label: 'HIDDEN / DISABLED', 
      bg: '#f1f5f9', 
      color: '#64748b',
      border: '1px solid #e2e8f0',
      isDisabled: true 
    };
  }
  if (isAdUpcoming(ad)) {
    return { 
      label: '🗓️ SCHEDULED (UPCOMING)', 
      bg: '#e0f2fe', 
      color: '#0369a1',
      border: '1px solid #bae6fd',
      isUpcoming: true 
    };
  }
  return { 
    label: '✓ LIVE ON STORE', 
    bg: '#dcfce7', 
    color: '#15803d',
    border: '1px solid #bbf7d0',
    isLive: true 
  };
};

/**
 * Computes remaining time until banner expires.
 * Returns isExpired: true once the end date/time is reached.
 */
export const getAdRemainingTime = (ad) => {
  const end = getAdEndDateTime(ad);
  if (!end) return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false, hasEnd: false };
  const now = Date.now();
  if (end.getTime() <= now) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, hasEnd: true };
  }
  const diffSec = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return { days, hours, minutes, seconds, isExpired: false, hasEnd: true };
};
