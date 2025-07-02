
import React, { useState } from 'react';
import { Calendar, Download, Filter } from 'lucide-react';
import { useTransactions } from '../hooks/useTransactions';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import StatCard from '../components/molecules/StatCard';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Loading from '../components/atoms/Loading';

const Laporan = () => {
  const [filters, setFilters] = useState({
    dateStart: '',
    dateEnd: '',
    minAmount: '',
    maxAmount: '',
    status: '',
    toAccount: ''
  });

  const { data: transactions, isLoading } = useTransactions(filters);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const exportData = () => {
    if (!transactions) return;
    
    const csvContent = [
      ['ID', 'Tanggal', 'Penerima', 'Bank', 'Nominal', 'Status', 'Keterangan'],
      ...transactions.map(t => [
        t.id,
        t.date,
        t.toAccountName,
        t.bank,
        t.amount,
        t.status,
        t.description
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-transaksi-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading size="lg" text="Loading reports..." />
      </div>
    );
  }

  // Process data for charts
  const processedData = React.useMemo(() => {
    if (!transactions) return {};

    const totalAmount = transactions.reduce((sum, t) => sum + t.amount, 0);
    const avgAmount = totalAmount / transactions.length || 0;

    // Daily trend
    const dailyData = transactions.reduce((acc, t) => {
      const date = t.date;
      if (!acc[date]) {
        acc[date] = { date, amount: 0, count: 0 };
      }
      acc[date].amount += t.amount;
      acc[date].count += 1;
      return acc;
    }, {});

    const trendData = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));

    // Status distribution
    const statusData = [
      { name: 'Berhasil', value: transactions.filter(t => t.status === 'Berhasil').length, color: '#10B981' },
      { name: 'Pending', value: transactions.filter(t => t.status === 'Pending').length, color: '#F59E0B' },
      { name: 'Gagal', value: transactions.filter(t => t.status === 'Gagal').length, color: '#EF4444' }
    ];

    // Top recipients
    const recipientData = Object.entries(
      transactions.reduce((acc, t) => {
        acc[t.toAccountName] = (acc[t.toAccountName] || 0) + t.amount;
        return acc;
      }, {})
    )
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([name, amount]) => ({ name, amount }));

    return {
      totalTransactions: transactions.length,
      totalAmount,
      avgAmount,
      trendData,
      statusData,
      recipientData
    };
  }, [transactions]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const COLORS = ['#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Laporan Transaksi</h1>
        <Button onClick={exportData}>
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Advanced Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center">
          <Filter className="w-5 h-5 mr-2" />
          Filter Laporan
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tanggal Mulai
            </label>
            <Input
              type="date"
              value={filters.dateStart}
              onChange={(e) => handleFilterChange('dateStart', e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tanggal Akhir
            </label>
            <Input
              type="date"
              value={filters.dateEnd}
              onChange={(e) => handleFilterChange('dateEnd', e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Status</option>
              <option value="Berhasil">Berhasil</option>
              <option value="Pending">Pending</option>
              <option value="Gagal">Gagal</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nominal Minimum
            </label>
            <Input
              type="number"
              value={filters.minAmount}
              onChange={(e) => handleFilterChange('minAmount', e.target.value)}
              placeholder="Minimal nominal"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nominal Maksimum
            </label>
            <Input
              type="number"
              value={filters.maxAmount}
              onChange={(e) => handleFilterChange('maxAmount', e.target.value)}
              placeholder="Maksimal nominal"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rekening Tujuan
            </label>
            <Input
              type="text"
              value={filters.toAccount}
              onChange={(e) => handleFilterChange('toAccount', e.target.value)}
              placeholder="Cari rekening tujuan"
            />
          </div>
        </div>

        <div className="mt-4">
          <Button 
            variant="outline" 
            onClick={() => setFilters({
              dateStart: '',
              dateEnd: '',
              minAmount: '',
              maxAmount: '',
              status: '',
              toAccount: ''
            })}
          >
            Reset Filter
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Total Transaksi"
          value={processedData.totalTransactions?.toString() || '0'}
          icon={Calendar}
        />
        <StatCard
          title="Total Nominal"
          value={formatCurrency(processedData.totalAmount || 0)}
          icon={Calendar}
        />
        <StatCard
          title="Rata-rata per Transaksi"
          value={formatCurrency(processedData.avgAmount || 0)}
          icon={Calendar}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Transaction Trend */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Trend Transaksi Harian</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={processedData.trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value) => [`Rp ${value.toLocaleString()}`, 'Amount']} />
              <Legend />
              <Line type="monotone" dataKey="amount" stroke="#8884d8" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Distribusi Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={processedData.statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {processedData.statusData?.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top Recipients */}
        <div className="bg-white rounded-lg shadow-md p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Top 5 Penerima Transfer</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={processedData.recipientData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => [`Rp ${value.toLocaleString()}`, 'Amount']} />
              <Bar dataKey="amount" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Detail Transaksi</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tanggal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Penerima
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nominal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions?.slice(0, 10).map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    #{transaction.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(transaction.date).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{transaction.toAccountName}</div>
                    <div className="text-sm text-gray-500">{transaction.toAccount}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {transaction.bank}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {formatCurrency(transaction.amount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      transaction.status === 'Berhasil' 
                        ? 'bg-green-100 text-green-800'
                        : transaction.status === 'Pending'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {transaction.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Laporan;
