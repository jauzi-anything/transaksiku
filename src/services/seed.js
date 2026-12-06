import { DEMO_PIN, STATUS, TRANSACTION_TYPES, transferFee } from '@/lib/constants';

/**
 * Deterministic demo data. The same seed gives the same people, account
 * numbers and amounts on every machine; dates are relative to "now" so the
 * dashboard always has activity for today and this month.
 *
 * Everything here is fictional: people, employer, account numbers and the
 * email (example.com is reserved for documentation by RFC 2606). Bank, biller
 * and e-wallet names only label where money goes.
 */

const mulberry32 = (seed) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const OWN_BANK = 'BCA';

const CONTACTS = [
  { name: 'Ahmad Rizki', bank: 'BCA', favorite: true },
  { name: 'Sari Dewi', bank: 'Mandiri', favorite: true },
  { name: 'Ibu Ratna Wulandari', bank: 'BRI', favorite: true },
  { name: 'Budi Santoso', bank: 'BRI' },
  { name: 'Linda Kusuma', bank: 'BNI' },
  { name: 'Eko Prasetyo', bank: 'CIMB Niaga' },
  { name: 'Maya Putri', bank: 'BCA' },
  { name: 'Rudi Hartono', bank: 'BSI' },
  { name: 'Fitri Lestari', bank: 'Permata' },
  { name: 'Agus Wijaya', bank: 'Danamon' },
  { name: 'Endang Suryani (Kos Melati)', bank: 'BCA', favorite: true },
  { name: 'Dimas Saputra', bank: 'Mandiri' },
];

const BILLS = [
  { name: 'PLN Prabayar', day: 3, min: 150_000, max: 300_000, description: 'Token listrik' },
  { name: 'IndiHome', day: 8, min: 385_000, max: 385_000, description: 'Internet rumah' },
  { name: 'BPJS Kesehatan', day: 10, min: 150_000, max: 150_000, description: 'Iuran bulanan' },
];

const WALLETS = ['GoPay', 'OVO', 'DANA', 'ShopeePay'];

const TRANSFER_NOTES = [
  'Patungan makan',
  'Bayar utang',
  'Titip belanja',
  'Kado ulang tahun',
  'Ongkos bensin',
  'Arisan',
];

const INCOMING_NOTES = ['Ganti uang tiket', 'Patungan liburan', 'Bayar utang', 'Titipan'];

// Bump when the seed changes so browsers with old demo data get the new set.
export const SEED_VERSION = 2;

const pad = (n, len) => String(n).padStart(len, '0');

export const createSeed = (now = new Date(), seed = 20251) => {
  const rand = mulberry32(seed);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const between = (min, max, step = 1000) =>
    Math.round((min + rand() * (max - min)) / step) * step;

  const usedNumbers = new Set();
  const accountNumber = () => {
    let value;
    do {
      value = String(Math.floor(1e9 + rand() * 9e9));
    } while (usedNumbers.has(value));
    usedNumbers.add(value);
    return value;
  };

  const ownAccountNumber = accountNumber();

  const accounts = CONTACTS.map((contact, i) => {
    const created = new Date(now);
    created.setDate(created.getDate() - (200 - i * 12));
    return {
      id: `acc_${pad(i + 1, 3)}`,
      name: contact.name,
      bank: contact.bank,
      accountNumber: accountNumber(),
      isFavorite: Boolean(contact.favorite),
      createdAt: created.toISOString(),
    };
  });

  const transactions = [];
  let seq = 0;
  const push = (date, tx) => {
    seq += 1;
    const ymd = `${pad(date.getFullYear() % 100, 2)}${pad(date.getMonth() + 1, 2)}${pad(date.getDate(), 2)}`;
    transactions.push({
      id: `TRX${ymd}${pad(seq, 4)}`,
      createdAt: date.toISOString(),
      ...tx,
    });
  };

  const status = (date) => {
    const ageHours = (now - date) / 36e5;
    const r = rand();
    if (ageHours < 30 && r < 0.3) return STATUS.PENDING;
    if (r > 0.93) return STATUS.FAILED;
    return STATUS.SUCCESS;
  };

  const at = (base, hourMin, hourMax) => {
    const d = new Date(base);
    d.setHours(hourMin + Math.floor(rand() * (hourMax - hourMin)), Math.floor(rand() * 60), 0, 0);
    return d;
  };

  const DAYS = 150;
  for (let offset = DAYS; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - offset);
    day.setHours(0, 0, 0, 0);

    // Salary on the 25th.
    if (day.getDate() === 25) {
      push(at(day, 8, 10), {
        direction: 'in',
        type: TRANSACTION_TYPES.INCOMING,
        counterpartyName: 'PT Contoh Karya Nusantara',
        accountNumber: '5210098812',
        bank: 'Mandiri',
        amount: 14_500_000,
        fee: 0,
        status: STATUS.SUCCESS,
        description: 'Gaji bulanan',
      });
    }

    // Monthly bills.
    BILLS.forEach((bill) => {
      if (day.getDate() === bill.day) {
        push(at(day, 7, 21), {
          direction: 'out',
          type: TRANSACTION_TYPES.PAYMENT,
          counterpartyName: bill.name,
          accountNumber: '',
          bank: bill.name,
          amount: between(bill.min, bill.max),
          fee: 2_500,
          status: STATUS.SUCCESS,
          description: bill.description,
        });
      }
    });

    // Rent on the 1st.
    if (day.getDate() === 1) {
      const landlord = accounts[10];
      push(at(day, 9, 12), {
        direction: 'out',
        type: TRANSACTION_TYPES.TRANSFER,
        counterpartyName: landlord.name,
        accountNumber: landlord.accountNumber,
        bank: landlord.bank,
        amount: 2_300_000,
        fee: transferFee(OWN_BANK, landlord.bank),
        status: STATUS.SUCCESS,
        description: 'Sewa kos bulanan',
      });
    }

    // Monthly support for parents on the 26th.
    if (day.getDate() === 26) {
      const mother = accounts[2];
      push(at(day, 18, 21), {
        direction: 'out',
        type: TRANSACTION_TYPES.TRANSFER,
        counterpartyName: mother.name,
        accountNumber: mother.accountNumber,
        bank: mother.bank,
        amount: 2_000_000,
        fee: transferFee(OWN_BANK, mother.bank),
        status: STATUS.SUCCESS,
        description: 'Kiriman bulanan',
      });
    }

    // Everyday activity.
    const count = rand() < 0.35 ? 0 : rand() < 0.75 ? 1 : 2;
    for (let i = 0; i < count; i += 1) {
      const when = at(day, 7, 23);
      if (when > now) continue;
      if (rand() < 0.3) {
        const wallet = pick(WALLETS);
        push(when, {
          direction: 'out',
          type: TRANSACTION_TYPES.TOPUP,
          counterpartyName: wallet,
          accountNumber: '',
          bank: wallet,
          amount: pick([50_000, 100_000, 150_000, 200_000, 300_000]),
          fee: 1_000,
          status: status(when),
          description: `Top up ${wallet}`,
        });
      } else {
        const contact = pick(accounts.slice(0, 10));
        push(when, {
          direction: 'out',
          type: TRANSACTION_TYPES.TRANSFER,
          counterpartyName: contact.name,
          accountNumber: contact.accountNumber,
          bank: contact.bank,
          amount: between(25_000, 750_000, 5_000),
          fee: transferFee(OWN_BANK, contact.bank),
          status: status(when),
          description: pick(TRANSFER_NOTES),
        });
      }
    }

    // Occasional incoming transfers from friends.
    if (rand() < 0.07) {
      const contact = pick(accounts.slice(0, 10));
      push(at(day, 9, 22), {
        direction: 'in',
        type: TRANSACTION_TYPES.INCOMING,
        counterpartyName: contact.name,
        accountNumber: contact.accountNumber,
        bank: contact.bank,
        amount: between(50_000, 1_200_000, 5_000),
        fee: 0,
        status: STATUS.SUCCESS,
        description: pick(INCOMING_NOTES),
      });
    }
  }

  transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const sessionTime = (hoursAgo) => new Date(now.getTime() - hoursAgo * 36e5).toISOString();

  return {
    version: SEED_VERSION,
    profile: {
      name: 'Raka Pratama',
      email: 'raka.pratama@example.com',
      bank: OWN_BANK,
      accountNumber: ownAccountNumber,
      openingBalance: 9_850_000,
    },
    security: {
      pin: DEMO_PIN,
    },
    accounts,
    transactions,
    sessions: [
      { id: 'ses_1', device: 'Chrome di Windows', type: 'desktop', location: 'Jakarta, Indonesia', lastActive: sessionTime(0), current: true },
      { id: 'ses_2', device: 'Aplikasi iOS di iPhone 15', type: 'mobile', location: 'Jakarta, Indonesia', lastActive: sessionTime(19) },
      { id: 'ses_3', device: 'Chrome di Android', type: 'mobile', location: 'Surabaya, Indonesia', lastActive: sessionTime(70) },
    ],
  };
};
