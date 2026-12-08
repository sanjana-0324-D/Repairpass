/**
 * Normalizes a date or YYYY-MM-DD string to a comparable YYYY-MM-DD key
 * without timezone-induced off-by-one-day shifts.
 */
const formatLocalDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDateOnlyKey = (value) => {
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

  // Date inputs (YYYY-MM-DD) are cast by Mongoose to UTC midnight (00:00:00.000Z).
  // Preserve that UTC calendar date regardless of server timezone.
  if (
    parsed.getUTCHours() === 0 &&
    parsed.getUTCMinutes() === 0 &&
    parsed.getUTCSeconds() === 0 &&
    parsed.getUTCMilliseconds() === 0
  ) {
    return parsed.toISOString().slice(0, 10);
  }

  return formatLocalDateKey(parsed);
};

const isPreferredDateExpired = (preferredDate, referenceDate = new Date()) => {
  const preferredKey = getDateOnlyKey(preferredDate);
  if (!preferredKey) return false;
  const todayKey = formatLocalDateKey(referenceDate);
  return preferredKey < todayKey;
};

module.exports = {
  formatLocalDateKey,
  getDateOnlyKey,
  isPreferredDateExpired
};
