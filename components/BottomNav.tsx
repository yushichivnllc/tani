'use client';

import React from 'react';
import Link from 'next/link';
import { Home, Search, Flame, Heart, MessageSquareText } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAppContext } from '@/lib/store';

export const BottomNav = () => {
  const pathname = usePathname();
  const { isWatchPartyOpen } = useAppContext();
  
  const navItems = [
    { icon: Home,   path: '/',       id: 'home' },
    { icon: Search, path: '/search', id: 'search' },
    { icon: MessageSquareText, path: '/chat', id: 'chat' },
    { icon: Heart,  path: '/favorites', id: 'favorites' },
  ];

  // Ẩn Bottom Nav khi mở Trạm Điểm Gian tránh vướng phím
  if (isWatchPartyOpen) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[85%] max-w-[380px] h-[64px] bg-white/92 border-2 border-white shadow-[0_12px_32px_rgba(18,89,72,0.16)] z-[900] flex items-center justify-around px-2 md:hidden rounded-[22px] backdrop-blur-xl">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
        const isChatTab = item.id === 'chat';
        
        return (
          <Link 
            key={item.id} 
            href={item.path}
            className={`w-12 h-12 flex items-center justify-center rounded-[16px] border transition-all duration-300 relative group ${
              isActive
                ? 'bg-[#2eb35f] text-white border-[#2eb35f] translate-y-[-2px] shadow-[0_10px_20px_rgba(46,179,95,0.35)]'
                : isChatTab
                  ? 'text-[#1e9e5b] border-transparent hover:bg-[#eafaf1]'
                  : 'text-[#5c8a7c] border-transparent hover:bg-[#eafaf1] hover:text-[#1e9e5b]'
            }`}
          >
            <Icon size={24} className={`relative z-10 transition-transform ${isActive ? 'scale-110 fill-current' : 'group-hover:scale-110'}`} />
          </Link>
        );
      })}
    </div>
  );
};
