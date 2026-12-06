/**
 * RFC 4180 CSV. Fields with commas, quotes or newlines are quoted and inner
 * quotes doubled. A UTF-8 BOM makes Excel read names like "Endang (Kos)"
 * and non-ASCII text correctly.
 */
const escapeCell = (value) => {
  const text = value == null ? '' : String(value);
  // Neutralize spreadsheet formula injection (=, +, -, @ at the start).
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const toCsv = (rows) => rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');

export const downloadCsv = (filename, rows) => {
  const blob = new Blob(['﻿', toCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke after the click has been processed; revoking synchronously can
  // cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
