
import React, { useState } from 'react';
import { User, Settings as SettingsIcon, Shield, Monitor, Smartphone, Lock } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { userSessions } from '../utils/dummyData';
import Button from '../components/atoms/Button';
import Input from '../components/atoms/Input';

const Settings = () => {
  const { user, theme, toggleTheme, updateUser } = useApp();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileData, setProfileData] = useState({
    name: user.name,
    email: user.email
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);

  const tabs = [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'app', label: 'Aplikasi', icon: SettingsIcon },
    { id: 'security', label: 'Keamanan', icon: Shield }
  ];

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateUser(profileData);
    alert('Profil berhasil diperbarui!');
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('Password baru tidak cocok!');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      alert('Password minimal 6 karakter!');
      return;
    }
    // Simulate password change
    alert('Password berhasil diubah!');
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const handleLogoutSession = (sessionId) => {
    if (window.confirm('Apakah Anda yakin ingin logout dari sesi ini?')) {
      alert('Berhasil logout dari sesi tersebut');
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Pengaturan</h1>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="flex">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4 mr-2 inline" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-20 h-20 rounded-full"
                />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">{user.name}</h3>
                  <p className="text-sm text-gray-500">{user.email}</p>
                  <Button variant="outline" size="sm" className="mt-2">
                    Ganti Foto
                  </Button>
                </div>
              </div>

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Lengkap
                  </label>
                  <Input
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Masukkan nama lengkap"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Masukkan email"
                  />
                </div>

                <Button type="submit">Simpan Perubahan</Button>
              </form>
            </div>
          )}

          {/* App Settings Tab */}
          {activeTab === 'app' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between py-4 border-b">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Mode Tampilan</h3>
                  <p className="text-sm text-gray-500">Pilih tema terang atau gelap</p>
                </div>
                <Button onClick={toggleTheme} variant="outline">
                  {theme === 'light' ? '🌙 Mode Gelap' : '☀️ Mode Terang'}
                </Button>
              </div>

              <div className="flex items-center justify-between py-4 border-b">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Bahasa</h3>
                  <p className="text-sm text-gray-500">Pilih bahasa aplikasi</p>
                </div>
                <select className="rounded-md border border-gray-300 px-3 py-2 text-sm">
                  <option value="id">Bahasa Indonesia</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-4 border-b">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Mata Uang</h3>
                  <p className="text-sm text-gray-500">Format mata uang default</p>
                </div>
                <select className="rounded-md border border-gray-300 px-3 py-2 text-sm">
                  <option value="IDR">Rupiah (IDR)</option>
                  <option value="USD">US Dollar (USD)</option>
                </select>
              </div>

              <div className="flex items-center justify-between py-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Notifikasi Push</h3>
                  <p className="text-sm text-gray-500">Terima notifikasi transaksi</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Change Password */}
              <div className="pb-6 border-b">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Ubah Password</h3>
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password Saat Ini
                    </label>
                    <Input
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                      placeholder="Masukkan password saat ini"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password Baru
                    </label>
                    <Input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                      placeholder="Masukkan password baru"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Konfirmasi Password Baru
                    </label>
                    <Input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      placeholder="Konfirmasi password baru"
                    />
                  </div>

                  <Button type="submit">Ubah Password</Button>
                </form>
              </div>

              {/* Two-Factor Authentication */}
              <div className="pb-6 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">Autentikasi 2 Faktor</h3>
                    <p className="text-sm text-gray-500">Tambahkan lapisan keamanan ekstra</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={is2FAEnabled}
                      onChange={(e) => setIs2FAEnabled(e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>

              {/* Active Sessions */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Sesi Aktif</h3>
                <div className="space-y-4">
                  {userSessions.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-gray-100 rounded-full">
                          {session.device.includes('iPhone') ? (
                            <Smartphone className="w-5 h-5 text-gray-600" />
                          ) : (
                            <Monitor className="w-5 h-5 text-gray-600" />
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {session.device}
                            {session.current && (
                              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Sesi Ini
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">{session.location}</div>
                          <div className="text-xs text-gray-400">Aktif terakhir: {session.lastActive}</div>
                        </div>
                      </div>
                      {!session.current && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleLogoutSession(session.id)}
                        >
                          <Lock className="w-4 h-4 mr-1" />
                          Logout
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
