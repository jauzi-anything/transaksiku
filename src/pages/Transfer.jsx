
import React, { useState } from 'react';
import { CreditCard, Clock, BookOpen, Receipt } from 'lucide-react';
import { useAccounts } from '../hooks/useAccounts';
import { useCreateTransaction } from '../hooks/useTransactions';
import { transferTemplates } from '../utils/dummyData';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';
import Loading from '../components/atoms/Loading';

const Transfer = () => {
  const [formData, setFormData] = useState({
    toAccount: '',
    toAccountName: '',
    bank: '',
    amount: '',
    description: '',
    pin: ''
  });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(1); // 1: form, 2: confirmation, 3: receipt
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const { data: savedAccounts } = useAccounts();
  const createTransactionMutation = useCreateTransaction();

  const validateForm = () => {
    const newErrors = {};
    if (!formData.toAccount.trim()) newErrors.toAccount = 'Nomor rekening tujuan wajib diisi';
    if (!/^\d{10,16}$/.test(formData.toAccount)) newErrors.toAccount = 'Nomor rekening harus 10-16 digit';
    if (!formData.toAccountName.trim()) newErrors.toAccountName = 'Nama penerima wajib diisi';
    if (!formData.bank) newErrors.bank = 'Bank tujuan wajib dipilih';
    if (!formData.amount || parseFloat(formData.amount) <= 0) newErrors.amount = 'Nominal harus lebih dari 0';
    if (parseFloat(formData.amount) > 10000000) newErrors.amount = 'Nominal maksimal Rp 10.000.000';
    if (!formData.description.trim()) newErrors.description = 'Keterangan wajib diisi';
    
    if (step === 2 && !formData.pin) newErrors.pin = 'PIN wajib diisi';
    if (step === 2 && formData.pin.length !== 6) newErrors.pin = 'PIN harus 6 digit';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      try {
        const transactionData = {
          type: 'Transfer',
          amount: parseFloat(formData.amount),
          toAccount: formData.toAccount,
          toAccountName: formData.toAccountName,
          bank: formData.bank,
          description: formData.description,
          fee: 2500
        };

        const result = await createTransactionMutation.mutateAsync(transactionData);
        
        setReceipt({
          transactionId: result.id,
          ...transactionData,
          timestamp: new Date().toLocaleString('id-ID'),
          status: 'Berhasil'
        });
        
        setStep(3);
      } catch (error) {
        console.error('Transfer failed:', error);
      }
    }
  };

  const handleSelectAccount = (account) => {
    setFormData(prev => ({
      ...prev,
      toAccount: account.accountNumber,
      toAccountName: account.name,
      bank: account.bank
    }));
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    setFormData(prev => ({
      ...prev,
      toAccount: template.toAccount,
      toAccountName: template.toAccountName,
      bank: template.bank,
      amount: template.amount.toString(),
      description: template.description
    }));
  };

  const resetForm = () => {
    setFormData({
      toAccount: '',
      toAccountName: '',
      bank: '',
      amount: '',
      description: '',
      pin: ''
    });
    setErrors({});
    setStep(1);
    setSelectedTemplate(null);
    setReceipt(null);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (step === 3 && receipt) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Receipt className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-green-600">Transfer Berhasil!</h2>
          </div>

          <div className="space-y-4 border-t border-b py-6">
            <div className="flex justify-between">
              <span className="text-gray-600">ID Transaksi</span>
              <span className="font-mono">{receipt.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Waktu</span>
              <span>{receipt.timestamp}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Penerima</span>
              <span className="font-medium">{receipt.toAccountName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Rekening Tujuan</span>
              <span>{receipt.toAccount} ({receipt.bank})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Nominal</span>
              <span className="font-bold text-lg">{formatCurrency(receipt.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Biaya Admin</span>
              <span>{formatCurrency(receipt.fee)}</span>
            </div>
            <div className="flex justify-between border-t pt-4">
              <span className="text-gray-600 font-medium">Total</span>
              <span className="font-bold text-lg">{formatCurrency(receipt.amount + receipt.fee)}</span>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <Button className="w-full" onClick={() => window.print()}>
              Cetak Struk
            </Button>
            <Button variant="outline" className="w-full" onClick={resetForm}>
              Transfer Lagi
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Transfer Dana</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center mb-6">
              <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-300'} mr-4`}>
                1
              </div>
              <span className={`font-medium ${step >= 1 ? 'text-blue-600' : 'text-gray-500'}`}>Detail Transfer</span>
              
              <div className={`flex-1 h-px ${step >= 2 ? 'bg-blue-600' : 'bg-gray-300'} mx-4`}></div>
              
              <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-300'} mr-4`}>
                2
              </div>
              <span className={`font-medium ${step >= 2 ? 'text-blue-600' : 'text-gray-500'}`}>Konfirmasi</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {step === 1 && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nomor Rekening Tujuan
                      </label>
                      <Input
                        type="text"
                        value={formData.toAccount}
                        onChange={(e) => setFormData(prev => ({ ...prev, toAccount: e.target.value }))}
                        error={errors.toAccount}
                        placeholder="Masukkan nomor rekening"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Bank Tujuan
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
                      </select>
                      {errors.bank && <p className="mt-1 text-sm text-red-600">{errors.bank}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama Penerima
                    </label>
                    <Input
                      type="text"
                      value={formData.toAccountName}
                      onChange={(e) => setFormData(prev => ({ ...prev, toAccountName: e.target.value }))}
                      error={errors.toAccountName}
                      placeholder="Masukkan nama penerima"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nominal Transfer
                    </label>
                    <Input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                      error={errors.amount}
                      placeholder="Masukkan nominal"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Keterangan
                    </label>
                    <Input
                      type="text"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      error={errors.description}
                      placeholder="Masukkan keterangan transfer"
                    />
                  </div>
                </>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-medium text-gray-900 mb-4">Detail Transfer</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Penerima:</span>
                        <span className="font-medium">{formData.toAccountName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Rekening:</span>
                        <span>{formData.toAccount} ({formData.bank})</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Nominal:</span>
                        <span className="font-bold">{formatCurrency(parseFloat(formData.amount))}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Biaya Admin:</span>
                        <span>{formatCurrency(2500)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2 font-bold">
                        <span>Total:</span>
                        <span>{formatCurrency(parseFloat(formData.amount) + 2500)}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      PIN Transfer
                    </label>
                    <Input
                      type="password"
                      value={formData.pin}
                      onChange={(e) => setFormData(prev => ({ ...prev, pin: e.target.value }))}
                      error={errors.pin}
                      placeholder="Masukkan PIN 6 digit"
                      maxLength={6}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-between">
                {step === 2 && (
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    Kembali
                  </Button>
                )}
                <Button 
                  type="submit" 
                  loading={createTransactionMutation.isPending}
                  className={step === 1 ? 'ml-auto' : ''}
                >
                  {step === 1 ? 'Lanjutkan' : 'Transfer Sekarang'}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Saved Accounts */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center">
              <CreditCard className="w-5 h-5 mr-2" />
              Rekening Tersimpan
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {savedAccounts?.slice(0, 5).map((account) => (
                <button
                  key={account.id}
                  onClick={() => handleSelectAccount(account)}
                  className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium">{account.name}</div>
                  <div className="text-sm text-gray-500">{account.accountNumber}</div>
                  <div className="text-xs text-gray-400">{account.bank}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Transfer Templates */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center">
              <BookOpen className="w-5 h-5 mr-2" />
              Template Transfer
            </h3>
            <div className="space-y-2">
              {transferTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleSelectTemplate(template)}
                  className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium">{template.name}</div>
                  <div className="text-sm text-gray-500">{template.toAccountName}</div>
                  <div className="text-xs text-gray-400">{formatCurrency(template.amount)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Scheduled Transfer */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Transfer Terjadwal
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Atur transfer otomatis untuk pembayaran rutin
            </p>
            <Button variant="outline" size="sm" className="w-full">
              Atur Jadwal
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Transfer;
