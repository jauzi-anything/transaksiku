
import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import Input from '../atoms/Input';
import Button from '../atoms/Button';

const SearchFilter = ({ onSearch, onFilter, placeholder = "Search..." }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    bank: '',
    status: '',
    dateRange: { start: '', end: '' }
  });

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      onSearch(searchTerm);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm, onSearch]);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilter(newFilters);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <Input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <select
          value={filters.bank}
          onChange={(e) => handleFilterChange('bank', e.target.value)}
          className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Banks</option>
          <option value="BCA">BCA</option>
          <option value="Mandiri">Mandiri</option>
          <option value="BRI">BRI</option>
          <option value="BNI">BNI</option>
          <option value="CIMB">CIMB</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Status</option>
          <option value="Berhasil">Berhasil</option>
          <option value="Pending">Pending</option>
          <option value="Gagal">Gagal</option>
        </select>

        <Button onClick={() => {
          setFilters({ bank: '', status: '', dateRange: { start: '', end: '' } });
          onFilter({});
        }}>
          Clear Filters
        </Button>
      </div>
    </div>
  );
};

export default SearchFilter;
