
import React, { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { useAccounts, useCreateAccount, useUpdateAccount, useDeleteAccount, useDeleteMultipleAccounts } from '../hooks/useAccounts';
import SearchFilter from '../components/molecules/SearchFilter';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Loading from '../components/atoms/Loading';

const Rekening = () => {
  const [filters, setFilters] = useState({});
  const [selectedAccounts, setSelectedAccounts] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    accountNumber: '',
    bank: ''
  });
  const [errors, setErrors] = useState({});

  const { data: accounts, isLoading } = useAccounts(filters);
  const createAccountMutation = useCreateAccount();
  const updateAccountMutation = useUpdateAccount();
  const deleteAccountMutation = useDeleteAccount();
  const deleteMultipleMutation = useDeleteMultipleAccounts();

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nama rekening wajib diisi';
    if (!formData.accountNumber.trim()) newErrors.accountNumber = 'Nomor rekening wajib diisi';
    if (!/^\d{10,16}$/.test(formData.accountNumber)) newErrors.accountNumber = 'Nomor rekening harus 10-16 digit';
    if (!formData.bank.trim()) newErrors.bank = 'Bank wajib dipilih';
    
    // Check for duplicate account number
    const duplicate = accounts?.find(acc => 
      acc.accountNumber === formData.accountNumber && acc.id !== editingAccount?.id
    );
    if (duplicate) newErrors.accountNumber = 'Nomor rekening sudah terdaftar';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingAccount) {
        await updateAccountMutation.mutateAsync({ id: editingAccount.id, ...formData });
      } else {
        await createAccountMutation.mutateAsync(formData);
      }
      handleCloseModal();
    } catch (error) {
      console.error('Error saving account:', error);
    }
  };

  const handleDelete = async (accountId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus rekening ini?')) {
      try {
        await deleteAccountMutation.mutateAsync(accountId);
      } catch (error) {
        console.error('Error deleting account:', error);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedAccounts.length === 0) return;
    
    if (window.confirm(`Apakah Anda yakin ingin menghapus ${selectedAccounts.length} rekening?`)) {
      try {
        await deleteMultipleMutation.mutateAsync(selectedAccounts);
        setSelectedAccounts([]);
      } catch (error) {
        console.error('Error deleting accounts:', error);
      }
    }
  };

  const handleEdit = (account) => {
    setEditingAccount(account);
    setFormData({
      name: account.name,
      accountNumber: account.accountNumber,
      bank: account.bank
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingAccount(null);
    setFormData({ name: '', accountNumber: '', bank: '' });
    setErrors({});
  };

  const handleSelectAccount = (accountId) => {
    setSelectedAccounts(prev => 
      prev.includes(accountId) 
        ? prev.filter(id => id !== accountId)
        : [...prev, accountId]
    );
  };

  const handleSelectAll = () => {
    if (selectedAccounts.length === accounts?.length) {
      setSelectedAccounts([]);
    } else {
      setSelectedAccounts(accounts?.map(acc => acc.id) || []);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading size="lg" text="Loading accounts..." />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Manajemen Rekening</h1>
        <div className="flex space-x-2">
          {selectedAccounts.length > 0 && (
            <Button 
              variant="destructive" 
              onClick={handleBulkDelete}
              loading={deleteMultipleMutation.isPending}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Hapus Terpilih ({selectedAccounts.length})
            </Button>
          )}
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Tambah Rekening
          </Button>
        </div>
      </div>

      <SearchFilter
        onSearch={(search) => setFilters(prev => ({ ...prev, search }))}
        onFilter={(newFilters) => setFilters(prev => ({ ...prev, ...newFilters }))}
        placeholder="Cari rekening..."
      />

      {/* Accounts Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedAccounts.length === accounts?.length && accounts?.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nomor Rekening
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tanggal Ditambahkan
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {accounts?.map((account) => (
                <tr key={account.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedAccounts.includes(account.id)}
                      onChange={() => handleSelectAccount(account.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="text-sm font-medium text-gray-900">{account.name}</div>
                      {account.isFavorite && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          ⭐ Favorit
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {account.accountNumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {account.bank}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(account.createdAt).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(account)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(account.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold mb-4">
              {editingAccount ? 'Edit Rekening' : 'Tambah Rekening'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Pemilik
                </label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  error={errors.name}
                  placeholder="Masukkan nama pemilik rekening"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nomor Rekening
                </label>
                <Input
                  type="text"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                  error={errors.accountNumber}
                  placeholder="Masukkan nomor rekening"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bank
                </label>
                <select
                  value={formData.bank}
                  onChange={(e) => setFormData(prev => ({ ...prev, bank: e.target.value }))}
                  className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Pilih Bank</option>
                  <option value="BCA">BCA</option>
                  <option value="Mandiri">Mandiri</option>
                  <option value="BRI">BRI</option>
                  <option value="BNI">BNI</option>
                  <option value="CIMB">CIMB</option>
                  <option value="Danamon">Danamon</option>
                  <option value="Permata">Permata</option>
                </select>
                {errors.bank && <p className="mt-1 text-sm text-red-600">{errors.bank}</p>}
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={handleCloseModal}>
                  Batal
                </Button>
                <Button 
                  type="submit" 
                  loading={createAccountMutation.isPending || updateAccountMutation.isPending}
                >
                  {editingAccount ? 'Update' : 'Simpan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rekening;
