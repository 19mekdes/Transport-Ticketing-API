/**
 * Safely parses Java LocalDateTime strings ("2026-12-23T08:30:00")
 * or Jackson/JSON-B numeric arrays ([2026, 12, 23, 8, 30, 0]).
 */
export function parseBackendDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  if (Array.isArray(value)) {
    const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = value;
    const d = new Date(year, month - 1, day, hour, minute, second);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  if (typeof value === 'string') {
    const normalized = value.includes(' ') && !value.includes('T')
      ? value.replace(' ', 'T')
      : value;
    const d = new Date(normalized);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  return null;
}

export function formatDateTime(value) {
  const date = parseBackendDateTime(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateOnly(value) {
  const date = parseBackendDateTime(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatTimeOnly(value) {
  const date = parseBackendDateTime(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDuration(startValue, endValue) {
  const start = parseBackendDateTime(startValue);
  const end = parseBackendDateTime(endValue);
  if (!start || !end) return '—';
  const diffMins = Math.max(0, Math.round((end - start) / 60000));
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function toLocalDateString(value) {
  const date = parseBackendDateTime(value);
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toInputDateTimeValue(value) {
  const date = parseBackendDateTime(value);
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

/**
 * Formats an HTML datetime-local input ("2026-12-25T08:30")
 * into Java LocalDateTime ISO format ("2026-12-25T08:30:00").
 */
export function toBackendLocalDateTime(inputVal) {
  if (!inputVal) return '';
  return inputVal.length === 16 ? `${inputVal}:00` : inputVal;
}

export function isUpcomingTrip(departureValue) {
  const dep = parseBackendDateTime(departureValue);
  if (!dep) return false;
  return dep.getTime() >= Date.now();
}
