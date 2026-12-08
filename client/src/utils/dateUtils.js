/**
 * Normalizes a date or YYYY-MM-DD string to a YYYY-MM-DD key
 * so date-only comparisons avoid timezone off-by-one-day errors.
 */
export function formatLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDateOnlyKey(value) {
  if (!value) return null;

  if (typeof value === 'string') {
    const dateOnlyMatch = value.trim().match(/^(\d{4}-\d{2}-\d{2})$/);
    if (dateOnlyMatch) {
      return dateOnlyMatch[1];
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  if (
    parsed.getUTCHours() === 0 &&
    parsed.getUTCMinutes() === 0 &&
    parsed.getUTCSeconds() === 0 &&
    parsed.getUTCMilliseconds() === 0
  ) {
    return parsed.toISOString().slice(0, 10);
  }

  return formatLocalDateKey(parsed);
}

export function isPreferredDateExpired(preferredDate, referenceDate = new Date()) {
  const preferredKey = getDateOnlyKey(preferredDate);
  if (!preferredKey) return false;
  const todayKey = formatLocalDateKey(referenceDate);
  return preferredKey < todayKey;
}

export function formatDateOnlyDisplay(value) {
  const key = getDateOnlyKey(value);
  if (!key) return 'N/A';
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
}
