
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, User, Calendar, TrendingUp } from 'lucide-react';
import StatCard from '../components/molecules/StatCard';
import DashboardCharts from '../components/organisms/DashboardCharts';
import Loading from '../components/atoms/Loading';
import { dashboardStats } from '../utils/dummyData';
import { useTransactionStats } from '../hooks/useTransactions';

const Dashboard = () => {
  const { data: stats, isLoading: statsLoading } = useTransactionStats();
  
  const { data: chartData, isLoading: chartLoading } = useQuery({
    queryKey: ['dashboard-charts'],
    queryFn: async () => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return {
        weeklyData: dashboardStats.weeklyData,
        monthlyComparison: dashboardStats.monthlyComparison,
        topRecipients: stats?.topRecipients || [],
        statusDistribution: stats?.statusDistribution || []
      };
    },
    enabled: !!stats,
    staleTime: 10 * 60 * 1000,
  });

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Analytics</h1>
        <div className="text-sm text-gray-500">
          Last updated: {new Date().toLocaleString('id-ID')}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Saldo"
          value={formatCurrency(dashboardStats.totalBalance)}
          change="+12.5% dari bulan lalu"
          icon={TrendingUp}
          trend="up"
        />
        <StatCard
          title="Transaksi Hari Ini"
          value={stats?.todayCount || 0}
          change="+5 dari kemarin"
          icon={Calendar}
          trend="up"
        />
        <StatCard
          title="Total Transaksi"
          value={formatCurrency(stats?.totalAmount || 0)}
          change="+8.2% dari minggu lalu"
          icon={BarChart}
          trend="up"
        />
        <StatCard
          title="Rekening Aktif"
          value="24"
          change="+3 bulan ini"
          icon={User}
          trend="up"
        />
      </div>

      {/* Charts Section */}
      {chartLoading ? (
        <div className="flex items-center justify-center h-96">
          <Loading size="lg" text="Loading charts..." />
        </div>
      ) : (
        <DashboardCharts data={chartData} />
      )}

      {/* Recent Transactions Summary */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Transaction Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {stats?.statusDistribution?.find(s => s.name === 'Berhasil')?.value || 0}
            </div>
            <div className="text-sm text-green-600">Berhasil</div>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              {stats?.statusDistribution?.find(s => s.name === 'Pending')?.value || 0}
            </div>
            <div className="text-sm text-yellow-600">Pending</div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              {stats?.statusDistribution?.find(s => s.name === 'Gagal')?.value || 0}
            </div>
            <div className="text-sm text-red-600">Gagal</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
