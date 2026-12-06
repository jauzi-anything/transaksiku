import {
  ACCOUNT_NUMBER_PATTERN,
  BANKS,
  MAX_TRANSFER,
  MIN_TRANSFER,
  PIN_LENGTH,
  PIN_LOCK_SECONDS,
  PIN_MAX_ATTEMPTS,
  STATUS,
  TRANSACTION_TYPES,
  transferFee,
} from '@/lib/constants';
import { formatIDR, onlyDigits } from '@/lib/format';
import { createSeed, SEED_VERSION } from './seed';

/**
 * Mock backend. Everything lives in one object persisted to localStorage, so
 * a transfer made on the Transfer page shows up in the balance, dashboard and
 * report. Swap this module for real HTTP calls without touching the UI.
 */

const STORAGE_KEY = 'transaksiku:db:v1';

const storage = (() => {
  try {
    const probe = '__transaksiku_probe__';
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    // Private mode or storage disabled: fall back to memory for this tab.
    const memory = new Map();
    return {
      getItem: (k) => (memory.has(k) ? memory.get(k) : null),
      setItem: (k, v) => memory.set(k, v),
      removeItem: (k) => memory.delete(k),
    };
  }
})();

let db = null;

const load = () => {
  if (db) return db;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    db = parsed?.version === SEED_VERSION ? parsed : createSeed();
  } catch {
    db = createSeed();
  }
  persist();
  return db;
};

const persist = () => {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Quota exceeded: keep working in memory.
  }
};

const latency = (ms = 280) =>
  new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 180));

const clone = (value) => structuredClone(value);

export class ApiError extends Error {
  constructor(message, field, extra = {}) {
    super(message);
    this.name = 'ApiError';
    this.field = field;
    Object.assign(this, extra);
  }
}

const newId = (prefix) =>
  `${prefix}_${(crypto.randomUUID?.() ?? `${Date.now()}${Math.random()}`).replace(/[^a-z0-9]/gi, '').slice(0, 12)}`;

const pad = (n, len = 2) => String(n).padStart(len, '0');

const newTransactionId = (date) => {
  const ymd = `${pad(date.getFullYear() % 100)}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  let id;
  do {
    id = `TRX${ymd}${pad(Math.floor(Math.random() * 1e6), 6)}`;
  } while (db.transactions.some((t) => t.id === id));
  return id;
};

/** Balance = opening + settled incoming - (settled or pending outgoing incl. fees). */
const computeBalance = (state) =>
  state.transactions.reduce((balance, t) => {
    if (t.status === STATUS.FAILED) return balance;
    if (t.direction === 'in') return t.status === STATUS.SUCCESS ? balance + t.amount : balance;
    return balance - t.amount - t.fee;
  }, state.profile.openingBalance);

// ---------- Profile ----------

export const getProfile = async () => {
  await latency(150);
  const state = load();
  return { ...clone(state.profile), balance: computeBalance(state) };
};

export const updateProfile = async ({ name, email }) => {
  await latency();
  const state = load();
  const cleanName = name?.trim();
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanName) throw new ApiError('Nama wajib diisi', 'name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail ?? '')) {
    throw new ApiError('Format email tidak valid', 'email');
  }
  state.profile = { ...state.profile, name: cleanName, email: cleanEmail };
  persist();
  return clone(state.profile);
};

// ---------- Saved accounts ----------

const validateAccount = (state, input, ignoreId) => {
  const name = input.name?.trim();
  const accountNumber = onlyDigits(input.accountNumber);
  const bank = input.bank;
  if (!name) throw new ApiError('Nama pemilik wajib diisi', 'name');
  if (!ACCOUNT_NUMBER_PATTERN.test(accountNumber)) {
    throw new ApiError('Nomor rekening harus 10–16 digit angka', 'accountNumber');
  }
  if (!BANKS.includes(bank)) throw new ApiError('Pilih bank tujuan', 'bank');
  const duplicate = state.accounts.find(
    (a) => a.accountNumber === accountNumber && a.bank === bank && a.id !== ignoreId,
  );
  if (duplicate) {
    throw new ApiError(`Rekening ini sudah tersimpan atas nama ${duplicate.name}`, 'accountNumber');
  }
  return { name, accountNumber, bank };
};

export const listAccounts = async () => {
  await latency();
  return clone(load().accounts);
};

export const createAccount = async (input) => {
  await latency();
  const state = load();
  const clean = validateAccount(state, input);
  const account = {
    id: newId('acc'),
    ...clean,
    isFavorite: Boolean(input.isFavorite),
    createdAt: new Date().toISOString(),
  };
  state.accounts.unshift(account);
  persist();
  return clone(account);
};

export const updateAccount = async ({ id, ...input }) => {
  await latency(200);
  const state = load();
  const index = state.accounts.findIndex((a) => a.id === id);
  if (index === -1) throw new ApiError('Rekening tidak ditemukan');
  const current = state.accounts[index];
  const touchesIdentity = ['name', 'accountNumber', 'bank'].some((k) => k in input);
  const clean = touchesIdentity
    ? validateAccount(state, { ...current, ...input }, id)
    : {};
  state.accounts[index] = {
    ...current,
    ...clean,
    ...('isFavorite' in input ? { isFavorite: Boolean(input.isFavorite) } : {}),
  };
  persist();
  return clone(state.accounts[index]);
};

export const deleteAccounts = async (ids) => {
  await latency();
  const state = load();
  const set = new Set(ids);
  state.accounts = state.accounts.filter((a) => !set.has(a.id));
  persist();
  return ids;
};

// ---------- Transactions ----------

export const listTransactions = async () => {
  await latency();
  return clone(load().transactions);
};

const pinGuard = { failures: 0, lockedUntil: 0 };

const verifyPin = (state, pin) => {
  const now = Date.now();
  if (pinGuard.lockedUntil > now) {
    const seconds = Math.ceil((pinGuard.lockedUntil - now) / 1000);
    throw new ApiError(`PIN terkunci. Coba lagi dalam ${seconds} detik.`, 'pin', { retryAt: pinGuard.lockedUntil });
  }
  if (pin !== state.security.pin) {
    pinGuard.failures += 1;
    if (pinGuard.failures >= PIN_MAX_ATTEMPTS) {
      pinGuard.failures = 0;
      pinGuard.lockedUntil = now + PIN_LOCK_SECONDS * 1000;
      throw new ApiError(
        `PIN salah ${PIN_MAX_ATTEMPTS} kali. Transfer dikunci ${PIN_LOCK_SECONDS} detik.`,
        'pin',
        { retryAt: pinGuard.lockedUntil },
      );
    }
    const left = PIN_MAX_ATTEMPTS - pinGuard.failures;
    throw new ApiError(`PIN salah. Sisa ${left} percobaan.`, 'pin');
  }
  pinGuard.failures = 0;
};

// Fictional names for account inquiry on numbers the demo has never seen.
const INQUIRY_NAMES = [
  'Andi Firmansyah', 'Putri Ayuningtyas', 'Hendra Gunawan', 'Nur Aisyah', 'Bayu Setiawan',
  'Wulan Sari', 'Yoga Pratama', 'Citra Maharani', 'Fajar Nugroho', 'Dewi Anggraini',
];

/**
 * Simulated account inquiry: banks return the registered owner's name for an
 * account number before money moves, so the sender can catch a typo.
 * Known numbers resolve to the saved/contact name; others get a stable
 * fictional name derived from the digits.
 */
export const inquireAccount = async ({ bank, accountNumber }) => {
  await latency(500);
  const digits = onlyDigits(accountNumber);
  if (!BANKS.includes(bank)) throw new ApiError('Pilih bank tujuan', 'bank');
  if (!ACCOUNT_NUMBER_PATTERN.test(digits)) {
    throw new ApiError('Nomor rekening harus 10–16 digit angka', 'accountNumber');
  }
  const state = load();
  if (digits === state.profile.accountNumber && bank === state.profile.bank) {
    throw new ApiError('Ini rekening kamu sendiri', 'accountNumber');
  }
  const known =
    state.accounts.find((a) => a.accountNumber === digits && a.bank === bank) ??
    state.transactions.find((t) => t.accountNumber === digits && t.bank === bank);
  if (known) return { name: known.name ?? known.counterpartyName, bank, accountNumber: digits };
  // Numbers ending in 0000 simulate "account not found".
  if (digits.endsWith('0000')) throw new ApiError('Rekening tidak ditemukan di bank tujuan', 'accountNumber');
  const hash = [...digits].reduce((h, c) => (h * 31 + Number(c)) % 1_000_003, 7);
  return { name: INQUIRY_NAMES[hash % INQUIRY_NAMES.length], bank, accountNumber: digits };
};

export const validateTransferDraft = (draft, balance, ownBank) => {
  const errors = {};
  const accountNumber = onlyDigits(draft.accountNumber);
  const amount = Number(onlyDigits(draft.amount));
  if (!draft.recipientName?.trim()) errors.recipientName = 'Cek rekening dulu untuk memastikan nama pemiliknya';
  if (!ACCOUNT_NUMBER_PATTERN.test(accountNumber)) {
    errors.accountNumber = 'Nomor rekening harus 10–16 digit angka';
  }
  if (!BANKS.includes(draft.bank)) errors.bank = 'Pilih bank tujuan';
  if (!amount) errors.amount = 'Masukkan nominal transfer';
  else if (amount < MIN_TRANSFER) errors.amount = `Minimal ${formatIDR(MIN_TRANSFER)}`;
  else if (amount > MAX_TRANSFER) errors.amount = `Maksimal ${formatIDR(MAX_TRANSFER)} per transaksi`;
  else if (balance != null && amount + transferFee(ownBank, draft.bank) > balance) {
    errors.amount = 'Saldo tidak cukup untuk nominal dan biaya admin';
  }
  if ((draft.description ?? '').length > 60) errors.description = 'Maksimal 60 karakter';
  return errors;
};

export const createTransfer = async ({ pin, saveRecipient, ...draft }) => {
  await latency(700);
  const state = load();
  verifyPin(state, pin);

  const balance = computeBalance(state);
  const errors = validateTransferDraft(draft, balance, state.profile.bank);
  const firstError = Object.entries(errors)[0];
  if (firstError) throw new ApiError(firstError[1], firstError[0]);

  const now = new Date();
  const accountNumber = onlyDigits(draft.accountNumber);
  const amount = Number(onlyDigits(draft.amount));
  const transaction = {
    id: newTransactionId(now),
    createdAt: now.toISOString(),
    direction: 'out',
    type: TRANSACTION_TYPES.TRANSFER,
    counterpartyName: draft.recipientName.trim(),
    accountNumber,
    bank: draft.bank,
    amount,
    fee: transferFee(state.profile.bank, draft.bank),
    status: STATUS.SUCCESS,
    description: draft.description?.trim() || 'Transfer',
  };
  state.transactions.unshift(transaction);

  const alreadySaved = state.accounts.some(
    (a) => a.accountNumber === accountNumber && a.bank === draft.bank,
  );
  if (saveRecipient && !alreadySaved) {
    state.accounts.unshift({
      id: newId('acc'),
      name: transaction.counterpartyName,
      accountNumber,
      bank: draft.bank,
      isFavorite: false,
      createdAt: now.toISOString(),
    });
  }

  persist();
  return { ...clone(transaction), balanceAfter: computeBalance(state) };
};

// ---------- Security ----------

export const changePin = async ({ currentPin, newPin }) => {
  await latency();
  const state = load();
  if (currentPin !== state.security.pin) throw new ApiError('PIN saat ini salah', 'currentPin');
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(newPin)) {
    throw new ApiError(`PIN baru harus ${PIN_LENGTH} digit angka`, 'newPin');
  }
  if (/^(\d)\1+$/.test(newPin) || '0123456789'.includes(newPin) || '9876543210'.includes(newPin)) {
    throw new ApiError('Hindari PIN berulang atau berurutan', 'newPin');
  }
  if (newPin === currentPin) throw new ApiError('PIN baru harus berbeda', 'newPin');
  state.security.pin = newPin;
  persist();
  return true;
};

export const listSessions = async () => {
  await latency(200);
  return clone(load().sessions);
};

export const revokeSession = async (id) => {
  await latency();
  const state = load();
  const session = state.sessions.find((s) => s.id === id);
  if (!session) throw new ApiError('Sesi tidak ditemukan');
  if (session.current) throw new ApiError('Sesi yang sedang dipakai tidak bisa diakhiri di sini');
  state.sessions = state.sessions.filter((s) => s.id !== id);
  persist();
  return id;
};

// ---------- Demo ----------

export const resetDemoData = async () => {
  await latency(400);
  db = createSeed();
  pinGuard.failures = 0;
  pinGuard.lockedUntil = 0;
  persist();
  return true;
};
