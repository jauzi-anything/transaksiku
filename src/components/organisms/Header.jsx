
import React from 'react';
import { Menu, User, Settings } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import Button from '../atoms/Button';

const Header = ({ onMenuToggle }) => {
  const { user, theme, toggleTheme } = useApp();

  return (
    <header className={`
      ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
      border-b px-4 py-3 flex items-center justify-between
    `}>
      <div className="flex items-center">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuToggle}
          className="lg:hidden mr-2"
        >
          <Menu className="w-5 h-5" />
        </Button>
        <h2 className={`text-xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Dashboard
        </h2>
      </div>

      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className={theme === 'dark' ? 'text-white' : 'text-gray-700'}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </Button>
        
        <div className="flex items-center space-x-2">
          <img
            src={user.avatar}
            alt={user.name}
            className="w-8 h-8 rounded-full"
          />
          <span className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-700'}`}>
            {user.name}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Header;
