/**
 * Centralized Bearer Token Authentication & Guest Session Helper
 * Automatically extracts JWT token from localStorage ('nexus_token')
 * Generates and persists a unique device/browser guest session ID ('nexus_guest_id')
 * Ensures each visitor has their OWN independent cart and wishlist!
 */
export const getGuestId = () => {
  try {
    let guestId = localStorage.getItem('nexus_guest_id');
    if (!guestId || guestId === 'guest_default' || guestId === 'undefined' || guestId === 'null') {
      guestId = 'gst_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
      localStorage.setItem('nexus_guest_id', guestId);
    }
    return guestId;
  } catch (e) {
    return null;
  }
};

export const getToken = () => {
  try {
    return localStorage.getItem('nexus_token');
  } catch (e) {
    return null;
  }
};

export const getAuthHeaders = (extraHeaders = {}) => {
  const token = getToken();
  const guestId = getGuestId();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(guestId ? { 'x-guest-id': guestId } : {}),
    ...extraHeaders
  };
};

export default getAuthHeaders;
