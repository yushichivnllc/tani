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
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[440px] h-[72px] bg-[#223020] shadow-[0_18px_44px_rgba(34,48,32,0.4)] z-[900] flex items-center justify-between px-3 md:hidden rounded-[22px]">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));

        return (
          <Link
            key={item.id}
            href={item.path}
            className="flex flex-col items-center justify-center gap-1 w-[18%] py-2 rounded-[16px] transition-all duration-300 group"
          >
            <Icon
              size={21}
              strokeWidth={isActive ? 2.6 : 2.2}
              className={`transition-all duration-300 ${isActive ? 'text-[#6fe07a] scale-110' : 'text-white/55 group-hover:text-white/85'}`}
            />
            <span className={`text-[9.5px] font-extrabold tracking-wide transition-colors ${isActive ? 'text-[#6fe07a]' : 'text-white/55 group-hover:text-white/85'}`}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
};
