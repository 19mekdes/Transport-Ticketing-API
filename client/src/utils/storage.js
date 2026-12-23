const TOKEN_KEY = 'swiftroute_auth_token';
const USER_KEY = 'swiftroute_auth_user';
const BOOKING_IDS_PREFIX = 'swiftroute_passenger_bookings_';

function parseJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  if (!token) return true;
  const payload = parseJwtPayload(token);
  if (!payload || !payload.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

export function getStoredToken() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token || isTokenExpired(token)) {
    clearStoredAuth();
    return null;
  }
  return token;
}

export function getStoredUser() {
  try {
    const token = getStoredToken();
    if (!token) return null;
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(token, user) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function clearStoredAuth() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

/**
 * Tracks booking IDs belonging to a passenger so they can be live-fetched
 * via GET /bookings/{id} on the backend.
 */
export function getTrackedBookingIds(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${BOOKING_IDS_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => Number.isInteger(Number(id))) : [];
  } catch {
    return [];
  }
}

export function addTrackedBookingId(userId, bookingId) {
  if (!userId || !bookingId) return;
  const idNum = Number(bookingId);
  if (Number.isNaN(idNum) || idNum <= 0) return;
  const current = getTrackedBookingIds(userId);
  if (!current.includes(idNum)) {
    const updated = [idNum, ...current];
    localStorage.setItem(`${BOOKING_IDS_PREFIX}${userId}`, JSON.stringify(updated));
  }
}

export function removeTrackedBookingId(userId, bookingId) {
  if (!userId || !bookingId) return;
  const idNum = Number(bookingId);
  const current = getTrackedBookingIds(userId).filter((id) => id !== idNum);
  localStorage.setItem(`${BOOKING_IDS_PREFIX}${userId}`, JSON.stringify(current));
}
