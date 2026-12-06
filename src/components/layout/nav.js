import { BookUser, FileBarChart2, LayoutDashboard, Send, Settings } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/app', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/app/transfer', label: 'Transfer', icon: Send },
  { to: '/app/rekening', label: 'Rekening tersimpan', icon: BookUser },
  { to: '/app/laporan', label: 'Laporan', icon: FileBarChart2 },
  { to: '/app/pengaturan', label: 'Pengaturan', icon: Settings },
];

/** Label of the nav item that owns a pathname (longest match wins). */
export const titleFor = (pathname) =>
  [...NAV_ITEMS]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => (item.end ? pathname === item.to || pathname === `${item.to}/` : pathname.startsWith(item.to)))
    ?.label ?? 'Transaksiku';
