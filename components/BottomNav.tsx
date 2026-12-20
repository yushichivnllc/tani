'use client';

import React from 'react';
import Link from 'next/link';
import { House, BookOpen, Images, Music, Heart } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAppContext } from '@/lib/store';

export const BottomNav = () => {
  const pathname = usePathname();
  const { isWatchPartyOpen, openSidePanel } = useAppContext();

  // Ẩn Bottom Nav khi mở Trạm Điểm Gian tránh vướng phím
  if (isWatchPartyOpen) return null;

  const navItems = [
    { icon: House, path: '/', id: 'home', label: 'Trang chủ' },
    { icon: BookOpen, path: '/novel', id: 'novel', label: 'Tiểu thuyết' },
    { icon: Images, path: '/images', id: 'images', label: 'Ảnh' },
    { icon: Music, path: '/music', id: 'music', label: 'Nhạc' },
    // "Yêu thích" mở bảng kho phim (như Sidebar) thay vì trang riêng
    { icon: Heart, path: null, id: 'favorites', label: 'Yêu thích' },
  ] as const;

  return (
    <div className="hidden max-lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[380px] h-[68px] bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_18px_44px_rgba(0,0,0,0.14)] z-[900] items-center justify-between px-5 rounded-full">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.path !== null && (pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path)));

        const inner = (
          <>
            {/* nút tròn kiểu pilo — chỉ icon */}
            <span
              className={`w-[48px] h-[48px] rounded-full flex items-center justify-center transition-all duration-300 ${
                isActive
                  ? 'bg-[#c6f432] shadow-[0_10px_22px_rgba(198,244,50,0.5)] scale-105'
                  : 'bg-[var(--terminal-bg-2)] group-hover:bg-[var(--terminal-panel-2)] group-hover:scale-105'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.6 : 2.1} className={isActive ? 'text-[#111211]' : 'text-[var(--terminal-ink-muted)] group-hover:text-[var(--terminal-ink)]'} />
            </span>
          </>
        );

        if (item.path === null) {
          return (
            <button key={item.id} type="button" onClick={() => openSidePanel('fav')} aria-label={item.label} title={item.label} className="flex items-center justify-center group">
              {inner}
            </button>
          );
        }

        return (
          <Link key={item.id} href={item.path} aria-label={item.label} title={item.label} className="flex items-center justify-center group">
            {inner}
          </Link>
        );
      })}
    </div>
  );
};
