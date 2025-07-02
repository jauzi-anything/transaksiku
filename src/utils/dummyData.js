
// Dummy data untuk aplikasi Transaksiku
export const transactions = [
  {
    id: 1,
    type: 'Transfer',
    amount: 500000,
    toAccount: '1234567890',
    toAccountName: 'Ahmad Rizki',
    bank: 'BCA',
    status: 'Berhasil',
    date: '2025-07-02',
    description: 'Transfer dana',
    fee: 2500
  },
  {
    id: 2,
    type: 'Top Up',
    amount: 100000,
    toAccount: '0987654321',
    toAccountName: 'Sari Dewi',
    bank: 'Mandiri',
    status: 'Berhasil',
    date: '2025-07-02',
    description: 'Top up saldo',
    fee: 0
  },
  {
    id: 3,
    type: 'Pembayaran',
    amount: 250000,
    toAccount: '1122334455',
    toAccountName: 'Budi Santoso',
    bank: 'BRI',
    status: 'Pending',
    date: '2025-07-01',
    description: 'Pembayaran tagihan',
    fee: 1000
  },
  {
    id: 4,
    type: 'Transfer',
    amount: 750000,
    toAccount: '5566778899',
    toAccountName: 'Linda Sari',
    bank: 'BNI',
    status: 'Berhasil',
    date: '2025-07-01',
    description: 'Transfer ke keluarga',
    fee: 2500
  },
  {
    id: 5,
    type: 'Transfer',
    amount: 300000,
    toAccount: '9988776655',
    toAccountName: 'Eko Prasetyo',
    bank: 'CIMB',
    status: 'Gagal',
    date: '2025-06-30',
    description: 'Transfer dana',
    fee: 2500
  },
  // ... adding more transactions for comprehensive data
  ...Array.from({ length: 45 }, (_, i) => ({
    id: i + 6,
    type: ['Transfer', 'Top Up', 'Pembayaran'][Math.floor(Math.random() * 3)],
    amount: Math.floor(Math.random() * 1000000) + 50000,
    toAccount: `${Math.floor(Math.random() * 9000000000) + 1000000000}`,
    toAccountName: ['Ahmad Rizki', 'Sari Dewi', 'Budi Santoso', 'Linda Sari', 'Eko Prasetyo', 'Maya Putri', 'Rudi Hartono', 'Fitri Lestari'][Math.floor(Math.random() * 8)],
    bank: ['BCA', 'Mandiri', 'BRI', 'BNI', 'CIMB', 'Danamon', 'Permata'][Math.floor(Math.random() * 7)],
    status: ['Berhasil', 'Pending', 'Gagal'][Math.floor(Math.random() * 3)],
    date: new Date(2025, 5, Math.floor(Math.random() * 30) + 1).toISOString().split('T')[0],
    description: ['Transfer dana', 'Pembayaran tagihan', 'Top up saldo', 'Transfer ke keluarga'][Math.floor(Math.random() * 4)],
    fee: Math.floor(Math.random() * 5000)
  }))
];

export const savedAccounts = [
  {
    id: 1,
    name: 'Ahmad Rizki',
    accountNumber: '1234567890',
    bank: 'BCA',
    createdAt: '2025-01-15',
    isFavorite: true
  },
  {
    id: 2,
    name: 'Sari Dewi',
    accountNumber: '0987654321',
    bank: 'Mandiri',
    createdAt: '2025-02-10',
    isFavorite: false
  },
  {
    id: 3,
    name: 'Budi Santoso',
    accountNumber: '1122334455',
    bank: 'BRI',
    createdAt: '2025-03-05',
    isFavorite: true
  },
  // ... adding more saved accounts
  ...Array.from({ length: 17 }, (_, i) => ({
    id: i + 4,
    name: ['Linda Sari', 'Eko Prasetyo', 'Maya Putri', 'Rudi Hartono', 'Fitri Lestari', 'Agus Wijaya', 'Dewi Sartika'][i % 7],
    accountNumber: `${Math.floor(Math.random() * 9000000000) + 1000000000}`,
    bank: ['BCA', 'Mandiri', 'BRI', 'BNI', 'CIMB', 'Danamon', 'Permata'][Math.floor(Math.random() * 7)],
    createdAt: new Date(2025, Math.floor(Math.random() * 6), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
    isFavorite: Math.random() > 0.7
  }))
];

export const dashboardStats = {
  totalBalance: 15750000,
  todayTransactions: 8,
  weeklyData: [
    { date: '2025-06-26', amount: 1200000, count: 5 },
    { date: '2025-06-27', amount: 800000, count: 3 },
    { date: '2025-06-28', amount: 1500000, count: 7 },
    { date: '2025-06-29', amount: 600000, count: 2 },
    { date: '2025-06-30', amount: 1100000, count: 4 },
    { date: '2025-07-01', amount: 1300000, count: 6 },
    { date: '2025-07-02', amount: 900000, count: 4 }
  ],
  monthlyComparison: [
    { month: 'Jan', income: 5000000, outcome: 4200000 },
    { month: 'Feb', income: 5500000, outcome: 4800000 },
    { month: 'Mar', income: 6000000, outcome: 5100000 },
    { month: 'Apr', income: 5800000, outcome: 4900000 },
    { month: 'May', income: 6200000, outcome: 5300000 },
    { month: 'Jun', income: 6500000, outcome: 5600000 }
  ]
};

export const transferTemplates = [
  {
    id: 1,
    name: 'Bayar Listrik',
    toAccount: '1234567890',
    toAccountName: 'PLN',
    bank: 'BCA',
    amount: 200000,
    description: 'Pembayaran listrik bulanan'
  },
  {
    id: 2,
    name: 'Transfer ke Orang Tua',
    toAccount: '0987654321',
    toAccountName: 'Ibu Sari',
    bank: 'Mandiri',
    amount: 1000000,
    description: 'Transfer bulanan ke orang tua'
  },
  {
    id: 3,
    name: 'Bayar Internet',
    toAccount: '1122334455',
    toAccountName: 'IndiHome',
    bank: 'BRI',
    amount: 350000,
    description: 'Pembayaran internet bulanan'
  }
];

export const userSessions = [
  {
    id: 1,
    device: 'Chrome on Windows',
    location: 'Jakarta, Indonesia',
    lastActive: '2025-07-02 10:30',
    current: true
  },
  {
    id: 2,
    device: 'Safari on iPhone',
    location: 'Jakarta, Indonesia',
    lastActive: '2025-07-01 18:45',
    current: false
  },
  {
    id: 3,
    device: 'Chrome on Android',
    location: 'Surabaya, Indonesia',
    lastActive: '2025-06-30 14:20',
    current: false
  }
];
