export function formatCurrency(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return 'ETB 0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'ETB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Extracts a human-readable error message from Axios error responses,
 * handling both JSON ({ error }, { message }) and plain-text responses
 * returned by Jakarta REST resources.
 */
export function extractErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;

  if (err.response) {
    const { data, status } = err.response;
    if (typeof data === 'string' && data.trim().length > 0) {
      // Strip potential HTML error pages from GlassFish
      if (data.trim().startsWith('<')) {
        return `Server error (${status}). Please try again.`;
      }
      return data.trim();
    }
    if (data && typeof data === 'object') {
      if (data.error) return String(data.error);
      if (data.message) return String(data.message);
    }
    if (status === 401) return 'Your session has expired. Please sign in again.';
    if (status === 403) return 'You do not have permission to perform this action.';
    if (status === 404) return 'The requested resource was not found.';
    if (status === 409) return 'This record conflicts with an existing entry.';
  }

  if (err.request && !err.response) {
    return 'Unable to reach the server. Verify the backend API is running on port 8080.';
  }

  return err.message || fallback;
}

export function getRoleDashboardPath(role) {
  switch ((role || '').toUpperCase()) {
    case 'ADMIN':
      return '/admin';
    case 'AGENT':
      return '/agent';
    case 'PASSENGER':
      return '/passenger';
    default:
      return '/login';
  }
}

export function formatRoleLabel(role) {
  switch ((role || '').toUpperCase()) {
    case 'ADMIN':
      return 'Administrator';
    case 'AGENT':
      return 'Station Agent';
    case 'PASSENGER':
      return 'Passenger';
    default:
      return role || 'User';
  }
}
