const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const numberFormatter = new Intl.NumberFormat('id-ID');

/** "Rp 1.250.000" */
export const formatIDR = (amount) => idrFormatter.format(Number(amount) || 0);

/** "1,3 jt" — for chart axes and tight spaces. */
export const formatCompact = (amount) => compactFormatter.format(Number(amount) || 0);

/** "1.250.000" — for amount inputs. */
export const formatNumber = (value) => numberFormatter.format(Number(value) || 0);

/** Keep only digits from user input. */
export const onlyDigits = (value) => String(value ?? '').replace(/\D/g, '');

/** "8730112245" -> "8730 1122 45" */
export const formatAccountNumber = (value) =>
  onlyDigits(value).replace(/(\d{4})(?=\d)/g, '$1 ');

/**
 * Local calendar date as YYYY-MM-DD.
 * `toISOString()` converts to UTC first, which shifts the date by one day
 * for WIB (UTC+7) between 00:00 and 07:00. Never use it for calendar dates.
 */
export const toLocalDate = (input = new Date()) => {
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Parse YYYY-MM-DD as a local date (not UTC). */
export const fromLocalDate = (value) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const formatDate = (input, options = {}) =>
  new Date(input).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });

export const formatDateTime = (input) =>
  new Date(input).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatTime = (input) =>
  new Date(input).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

/** "Hari ini", "Kemarin", or "12 Nov 2026" */
export const formatRelativeDay = (input) => {
  const date = toLocalDate(new Date(input));
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date === toLocalDate(today)) return 'Hari ini';
  if (date === toLocalDate(yesterday)) return 'Kemarin';
  return formatDate(input);
};

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const percentChange = (current, previous) => {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
};
