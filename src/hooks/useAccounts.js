
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { savedAccounts as mockAccounts } from '../utils/dummyData';

let accountsStorage = [...mockAccounts];

const fetchAccounts = async (filters = {}) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  
  let filteredAccounts = [...accountsStorage];
  
  if (filters.search) {
    filteredAccounts = filteredAccounts.filter(acc => 
      acc.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      acc.bank.toLowerCase().includes(filters.search.toLowerCase())
    );
  }
  
  if (filters.bank) {
    filteredAccounts = filteredAccounts.filter(acc => acc.bank === filters.bank);
  }
  
  // Sorting
  if (filters.sortBy) {
    filteredAccounts.sort((a, b) => {
      if (filters.sortBy === 'name') return a.name.localeCompare(b.name);
      if (filters.sortBy === 'bank') return a.bank.localeCompare(b.bank);
      if (filters.sortBy === 'date') return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });
  }
  
  return filteredAccounts;
};

const createAccount = async (accountData) => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const newAccount = {
    id: Date.now(),
    ...accountData,
    createdAt: new Date().toISOString().split('T')[0],
    isFavorite: false
  };
  
  accountsStorage.push(newAccount);
  return newAccount;
};

const updateAccount = async ({ id, ...updates }) => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const index = accountsStorage.findIndex(acc => acc.id === id);
  if (index !== -1) {
    accountsStorage[index] = { ...accountsStorage[index], ...updates };
    return accountsStorage[index];
  }
  throw new Error('Account not found');
};

const deleteAccount = async (id) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  
  accountsStorage = accountsStorage.filter(acc => acc.id !== id);
  return id;
};

const deleteMultipleAccounts = async (ids) => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  accountsStorage = accountsStorage.filter(acc => !ids.includes(acc.id));
  return ids;
};

export const useAccounts = (filters = {}) => {
  return useQuery({
    queryKey: ['accounts', filters],
    queryFn: () => fetchAccounts(filters),
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateAccount = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createAccount,
    onMutate: async (newAccount) => {
      await queryClient.cancelQueries({ queryKey: ['accounts'] });
      
      const previousAccounts = queryClient.getQueryData(['accounts']);
      
      queryClient.setQueryData(['accounts'], (old) => {
        const optimisticAccount = {
          id: Date.now(),
          ...newAccount,
          createdAt: new Date().toISOString().split('T')[0],
          isFavorite: false
        };
        return old ? [optimisticAccount, ...old] : [optimisticAccount];
      });
      
      return { previousAccounts };
    },
    onError: (err, newAccount, context) => {
      queryClient.setQueryData(['accounts'], context.previousAccounts);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};

export const useUpdateAccount = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: updateAccount,
    onMutate: async (updatedAccount) => {
      await queryClient.cancelQueries({ queryKey: ['accounts'] });
      
      const previousAccounts = queryClient.getQueryData(['accounts']);
      
      queryClient.setQueryData(['accounts'], (old) => {
        return old?.map(acc => 
          acc.id === updatedAccount.id ? { ...acc, ...updatedAccount } : acc
        );
      });
      
      return { previousAccounts };
    },
    onError: (err, updatedAccount, context) => {
      queryClient.setQueryData(['accounts'], context.previousAccounts);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};

export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteAccount,
    onMutate: async (accountId) => {
      await queryClient.cancelQueries({ queryKey: ['accounts'] });
      
      const previousAccounts = queryClient.getQueryData(['accounts']);
      
      queryClient.setQueryData(['accounts'], (old) => {
        return old?.filter(acc => acc.id !== accountId);
      });
      
      return { previousAccounts };
    },
    onError: (err, accountId, context) => {
      queryClient.setQueryData(['accounts'], context.previousAccounts);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};

export const useDeleteMultipleAccounts = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteMultipleAccounts,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
};
