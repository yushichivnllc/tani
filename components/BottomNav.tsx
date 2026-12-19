'use client';

import React from 'react';
import Link from 'next/link';
import { House, Search, Music2, Heart, MessageSquareText } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAppContext } from '@/lib/store';

export const BottomNav = () => {
  const pathname = usePathname();
  const { isWatchPartyOpen } = useAppContext();

  // Ẩn Bottom Nav khi mở Trạm Điểm Gian tránh vướng phím
  if (isWatchPartyOpen) return null;

  const navItems = [
    { icon: House, path: '/', id: 'home', label: 'Trang chủ' },
    { icon: Search, path: '/search', id: 'search', label: 'Tìm kiếm' },
    { icon: MessageSquareText, path: '/chat', id: 'chat', label: 'Chat' },
    { icon: Music2, path: '/music', id: 'music', label: 'Nhạc' },
    { icon: Heart, path: '/favorites', id: 'favorites', label: 'Yêu thích' },
  ];

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[440px] h-[76px] bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_18px_44px_rgba(0,0,0,0.14)] z-[900] flex items-center justify-between px-4 md:hidden rounded-full">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));

        return (
          <Link
            key={item.id}
            href={item.path}
            className="flex flex-col items-center justify-center gap-1 group"
          >
            {/* nút tròn kiểu pilo */}
            <span
              className={`w-[46px] h-[46px] rounded-full flex items-center justify-center transition-all duration-300 ${
                isActive
                  ? 'bg-[#c6f432] shadow-[0_10px_22px_rgba(198,244,50,0.5)] scale-105'
                  : 'bg-[var(--terminal-bg-2)] group-hover:bg-[var(--terminal-panel-2)] group-hover:scale-105'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.6 : 2.1} className={isActive ? 'text-[#111211]' : 'text-[var(--terminal-ink-muted)] group-hover:text-[var(--terminal-ink)]'} />
            </span>
            <span className={`text-[9px] font-semibold tracking-wide ${isActive ? 'text-[var(--terminal-ink)]' : 'text-[var(--terminal-ink-muted)]'}`}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
};
