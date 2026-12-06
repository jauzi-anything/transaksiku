export const BANKS = [
  'BCA',
  'Mandiri',
  'BRI',
  'BNI',
  'BSI',
  'CIMB Niaga',
  'Danamon',
  'Permata',
];

export const STATUS = {
  SUCCESS: 'Berhasil',
  PENDING: 'Diproses',
  FAILED: 'Gagal',
};

export const STATUS_LIST = [STATUS.SUCCESS, STATUS.PENDING, STATUS.FAILED];

export const TRANSACTION_TYPES = {
  TRANSFER: 'Transfer',
  PAYMENT: 'Pembayaran',
  TOPUP: 'Top up e-wallet',
  INCOMING: 'Dana masuk',
};

export const MIN_TRANSFER = 10_000;
export const MAX_TRANSFER = 25_000_000;
export const INTERBANK_FEE = 2_500;

/** Same-bank transfers are free; interbank uses the BI-FAST flat fee. */
export const transferFee = (fromBank, toBank) =>
  fromBank && toBank && fromBank === toBank ? 0 : INTERBANK_FEE;

export const ACCOUNT_NUMBER_PATTERN = /^\d{10,16}$/;

export const PIN_LENGTH = 6;
export const DEMO_PIN = '123456';
export const PIN_MAX_ATTEMPTS = 3;
export const PIN_LOCK_SECONDS = 30;
