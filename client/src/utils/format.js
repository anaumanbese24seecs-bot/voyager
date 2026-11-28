export const IMAGE_FALLBACK =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%25%22 height=%22100%25%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23E9DCC7%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%236B6B6B%22 font-family=%22Inter%2C sans-serif%22 font-size=%2214%22%3EImage%20unavailable%3C/text%3E%3C/svg%3E';

export const formatPKR = (value) => `PKR ${Number(value || 0).toLocaleString('en-PK')}`;

export const formatDate = (value, options = {}) => {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
};

export const formatDateShort = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    : '';

export const formatDateRange = (start, end) => {
  if (!start || !end) return '';
  const a = new Date(start);
  const b = new Date(end);
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${a.getUTCDate()} – ${b.getUTCDate()} ${b.toLocaleDateString('en-GB', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })}`;
  }
  return `${formatDate(a)} – ${formatDate(b)}`;
};

export const isoDate = (value = new Date()) => new Date(value).toISOString().slice(0, 10);

export const todayIso = () => isoDate(new Date());

export const daysBetween = (start, end) => {
  if (!start || !end) return 0;
  return Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000));
};

export const dayLabel = (date) =>
  date
    ? new Date(date).toLocaleDateString('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      })
    : '';

export const statusClass = (status = '') => {
  const value = String(status).toLowerCase();
  if (['confirmed', 'completed'].includes(value)) return 'status-confirmed';
  if (['pending', 'planning', 'upcoming'].includes(value)) return 'status-pending';
  if (['cancelled'].includes(value)) return 'status-cancelled';
  if (['active'].includes(value)) return 'status-active';
  return 'status-neutral';
};

export const capitalize = (value = '') => value.charAt(0).toUpperCase() + value.slice(1);

export const to12Hour = (time = '') => {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
};

export const splitList = (value = '') =>
  String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export const truncate = (value = '', length = 160) =>
  value.length > length ? `${value.slice(0, length).trim()}…` : value;

export const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
