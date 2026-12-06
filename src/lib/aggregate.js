import { STATUS, STATUS_LIST } from './constants';
import { fromLocalDate, toLocalDate } from './format';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const isSettled = (t) => t.status === STATUS.SUCCESS;

/** Money actually moved: failed transactions never count toward totals. */
export const sumOut = (list) =>
  list.reduce((s, t) => (t.direction === 'out' && isSettled(t) ? s + t.amount + t.fee : s), 0);

export const sumIn = (list) =>
  list.reduce((s, t) => (t.direction === 'in' && isSettled(t) ? s + t.amount : s), 0);

export const monthKey = (iso) => toLocalDate(new Date(iso)).slice(0, 7);

export const inMonth = (list, date = new Date()) => {
  const key = toLocalDate(date).slice(0, 7);
  return list.filter((t) => monthKey(t.createdAt) === key);
};

export const previousMonthDate = (date = new Date()) =>
  new Date(date.getFullYear(), date.getMonth() - 1, 1);

/** Last `count` months of income vs spending, oldest first. */
export const monthlyCashflow = (list, count = 6, now = new Date()) => {
  const buckets = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: toLocalDate(d).slice(0, 7),
      label: MONTHS_SHORT[d.getMonth()],
      masuk: 0,
      keluar: 0,
    });
  }
  const byKey = Object.fromEntries(buckets.map((b) => [b.key, b]));
  list.forEach((t) => {
    const bucket = byKey[monthKey(t.createdAt)];
    if (!bucket || !isSettled(t)) return;
    if (t.direction === 'in') bucket.masuk += t.amount;
    else bucket.keluar += t.amount + t.fee;
  });
  return buckets;
};

/** Daily spending between two local dates (inclusive), zero-filled. */
export const dailySpending = (list, startDate, endDate) => {
  const start = fromLocalDate(startDate);
  const end = fromLocalDate(endDate);
  const days = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push({ date: toLocalDate(d), keluar: 0, masuk: 0 });
  }
  const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
  list.forEach((t) => {
    const day = byDate[toLocalDate(new Date(t.createdAt))];
    if (!day || !isSettled(t)) return;
    if (t.direction === 'in') day.masuk += t.amount;
    else day.keluar += t.amount + t.fee;
  });
  return days;
};

export const statusCounts = (list) =>
  STATUS_LIST.map((status) => ({
    status,
    count: list.filter((t) => t.status === status).length,
  }));

export const topRecipients = (list, limit = 5) => {
  const totals = new Map();
  list.forEach((t) => {
    if (t.direction !== 'out' || !isSettled(t)) return;
    const key = `${t.counterpartyName}|${t.bank}`;
    const entry = totals.get(key) ?? { name: t.counterpartyName, bank: t.bank, amount: 0, count: 0 };
    entry.amount += t.amount;
    entry.count += 1;
    totals.set(key, entry);
  });
  return [...totals.values()].sort((a, b) => b.amount - a.amount).slice(0, limit);
};

/** Unique recent transfer recipients, newest first. */
export const recentRecipients = (list, limit = 4) => {
  const seen = new Set();
  const result = [];
  for (const t of list) {
    if (t.direction !== 'out' || !t.accountNumber || t.type !== 'Transfer') continue;
    const key = `${t.accountNumber}|${t.bank}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ name: t.counterpartyName, accountNumber: t.accountNumber, bank: t.bank, lastAmount: t.amount });
    if (result.length === limit) break;
  }
  return result;
};

/**
 * Group transactions (newest first) into calendar days for a ledger view.
 * `net` counts settled money only, like the balance does.
 */
export const groupByDay = (list) => {
  const groups = [];
  const byDate = new Map();
  list.forEach((t) => {
    const date = toLocalDate(new Date(t.createdAt));
    let group = byDate.get(date);
    if (!group) {
      group = { date, items: [], net: 0 };
      byDate.set(date, group);
      groups.push(group);
    }
    group.items.push(t);
    if (isSettled(t)) group.net += t.direction === 'in' ? t.amount : -(t.amount + t.fee);
  });
  return groups;
};
