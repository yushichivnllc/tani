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

  const leftItems = [
    { icon: House, path: '/', id: 'home', label: 'Trang chủ' },
    { icon: MessageSquareText, path: '/chat', id: 'chat', label: 'Chat' },
  ];
  const rightItems = [
    { icon: Music2, path: '/music', id: 'music', label: 'Nhạc' },
    { icon: Heart, path: '/favorites', id: 'favorites', label: 'Yêu thích' },
  ];

  const renderTab = (item: { icon: typeof House; path: string; id: string; label: string }) => {
    const Icon = item.icon;
    const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
    return (
      <Link
        key={item.id}
        href={item.path}
        className="flex flex-col items-center justify-center gap-0.5 w-14 py-1 rounded-2xl transition-all duration-300 group"
      >
        <span className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${
          isActive
            ? 'bg-[#3b7bf0]/12 text-[#3b7bf0]'
            : 'text-[#67799b] group-hover:bg-[#3b7bf0]/8 group-hover:text-[#3b7bf0]'
        }`}>
          <Icon size={21} strokeWidth={isActive ? 2.6 : 2.2} className={isActive ? 'scale-110' : 'group-hover:scale-105'} />
        </span>
        <span className={`text-[9.5px] font-extrabold tracking-wide ${isActive ? 'text-[#3b7bf0]' : 'text-[#67799b]'}`}>
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[420px] h-[70px] bg-white/95 shadow-[0_18px_44px_rgba(43,108,230,0.18)] z-[900] flex items-center justify-between px-4 md:hidden rounded-[24px] backdrop-blur-xl">
      {leftItems.map(renderTab)}

      {/* FAB giữa — nút tìm kiếm (kiểu nút tròn đậm của app mobile) */}
      <Link
        href="/search"
        className="relative -translate-y-4 w-[58px] h-[58px] rounded-full bg-[#17181c] shadow-[0_16px_34px_rgba(23,24,28,0.35)] flex items-center justify-center transition-transform duration-300 hover:scale-105 active:scale-95"
      >
        <span className="absolute inset-[5px] rounded-full border-2 border-white/15"></span>
        <Search size={23} strokeWidth={2.6} className="text-white" />
      </Link>

      {rightItems.map(renderTab)}
    </div>
  );
};
