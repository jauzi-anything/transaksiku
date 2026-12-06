import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '@/services/api';

/**
 * One query key per resource. Filtering, sorting and paging happen in the
 * component with useMemo, so changing a filter never refetches or unmounts
 * the page (which used to reset inputs and steal focus).
 */
export const keys = {
  profile: ['profile'],
  accounts: ['accounts'],
  transactions: ['transactions'],
  sessions: ['sessions'],
};

export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: api.getProfile });
export const useAccounts = () => useQuery({ queryKey: keys.accounts, queryFn: api.listAccounts });
export const useTransactions = () =>
  useQuery({ queryKey: keys.transactions, queryFn: api.listTransactions });
export const useSessions = () => useQuery({ queryKey: keys.sessions, queryFn: api.listSessions });

export const useCreateAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createAccount,
    onSuccess: (account) => {
      qc.setQueryData(keys.accounts, (old = []) => [account, ...old]);
    },
  });
};

export const useUpdateAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.updateAccount,
    // Optimistic: favorites toggle instantly; rolled back if the call fails.
    onMutate: async ({ id, ...changes }) => {
      await qc.cancelQueries({ queryKey: keys.accounts });
      const previous = qc.getQueryData(keys.accounts);
      qc.setQueryData(keys.accounts, (old = []) =>
        old.map((a) => (a.id === id ? { ...a, ...changes } : a)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) qc.setQueryData(keys.accounts, context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.accounts }),
  });
};

export const useDeleteAccounts = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteAccounts,
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: keys.accounts });
      const previous = qc.getQueryData(keys.accounts);
      const set = new Set(ids);
      qc.setQueryData(keys.accounts, (old = []) => old.filter((a) => !set.has(a.id)));
      return { previous };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) qc.setQueryData(keys.accounts, context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.accounts }),
  });
};

export const useInquireAccount = () => useMutation({ mutationFn: api.inquireAccount });

export const useCreateTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createTransfer,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.transactions });
      qc.invalidateQueries({ queryKey: keys.profile });
      qc.invalidateQueries({ queryKey: keys.accounts });
    },
  });
};

export const useUpdateProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.updateProfile,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.profile }),
  });
};

export const useChangePin = () => useMutation({ mutationFn: api.changePin });

export const useRevokeSession = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.revokeSession,
    onSuccess: (id) =>
      qc.setQueryData(keys.sessions, (old = []) => old.filter((s) => s.id !== id)),
  });
};

export const useResetDemo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.resetDemoData,
    onSuccess: () => qc.invalidateQueries(),
  });
};
