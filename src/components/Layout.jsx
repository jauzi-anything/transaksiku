
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './organisms/Sidebar';
import Header from './organisms/Header';
import { useApp } from '../contexts/AppContext';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { theme } = useApp();

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="flex">
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
        
        <div className="flex-1 lg:ml-64">
          <Header onMenuToggle={toggleSidebar} />
          
          <main className={`${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} min-h-screen`}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default Layout;
