
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { transactions as mockTransactions } from '../utils/dummyData';

// Mock API functions
const fetchTransactions = async (filters = {}) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  let filteredTransactions = [...mockTransactions];
  
  if (filters.search) {
    filteredTransactions = filteredTransactions.filter(t => 
      t.toAccountName.toLowerCase().includes(filters.search.toLowerCase()) ||
      t.description.toLowerCase().includes(filters.search.toLowerCase())
    );
  }
  
  if (filters.status) {
    filteredTransactions = filteredTransactions.filter(t => t.status === filters.status);
  }
  
  if (filters.bank) {
    filteredTransactions = filteredTransactions.filter(t => t.bank === filters.bank);
  }
  
  if (filters.dateRange?.start && filters.dateRange?.end) {
    filteredTransactions = filteredTransactions.filter(t => 
      t.date >= filters.dateRange.start && t.date <= filters.dateRange.end
    );
  }
  
  return filteredTransactions;
};

const createTransaction = async (transactionData) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const newTransaction = {
    id: Date.now(),
    ...transactionData,
    date: new Date().toISOString().split('T')[0],
    status: 'Berhasil'
  };
  
  return newTransaction;
};

export const useTransactions = (filters = {}) => {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => fetchTransactions(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useCreateTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createTransaction,
    onSuccess: (newTransaction) => {
      // Optimistic update
      queryClient.setQueryData(['transactions'], (old) => {
        return old ? [newTransaction, ...old] : [newTransaction];
      });
      
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
};

export const useTransactionStats = () => {
  return useQuery({
    queryKey: ['transaction-stats'],
    queryFn: async () => {
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const today = new Date().toISOString().split('T')[0];
      const todayTransactions = mockTransactions.filter(t => t.date === today);
      
      const statusDistribution = [
        { name: 'Berhasil', value: mockTransactions.filter(t => t.status === 'Berhasil').length },
        { name: 'Pending', value: mockTransactions.filter(t => t.status === 'Pending').length },
        { name: 'Gagal', value: mockTransactions.filter(t => t.status === 'Gagal').length }
      ];
      
      const topRecipients = Object.entries(
        mockTransactions.reduce((acc, t) => {
          acc[t.toAccountName] = (acc[t.toAccountName] || 0) + t.amount;
          return acc;
        }, {})
      )
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([name, amount]) => ({ name, amount }));
      
      return {
        todayCount: todayTransactions.length,
        totalAmount: mockTransactions.reduce((sum, t) => sum + t.amount, 0),
        statusDistribution,
        topRecipients
      };
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};
