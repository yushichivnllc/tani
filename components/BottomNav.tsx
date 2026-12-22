'use client';

import React from 'react';
import Link from 'next/link';
import { House, BookOpen, Images, Music, Trophy } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAppContext } from '@/lib/store';

export const BottomNav = () => {
  const pathname = usePathname();
  const { isWatchPartyOpen } = useAppContext();

  // Ẩn Bottom Nav khi mở Trạm Điểm Gian tránh vướng phím
  if (isWatchPartyOpen) return null;

  const navItems = [
    { icon: House, path: '/', id: 'home', label: 'Trang chủ' },
    { icon: BookOpen, path: '/novel', id: 'novel', label: 'Tiểu thuyết' },
    { icon: Images, path: '/images', id: 'images', label: 'Ảnh' },
    { icon: Music, path: '/music', id: 'music', label: 'Nhạc' },
    { icon: Trophy, path: '/ranking', id: 'ranking', label: 'Bảng xếp hạng anime' },
  ] as const;

  return (
    <div className="site-bottom-bar hidden max-lg:flex fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[90%] max-w-[310px] h-[48px] bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_18px_44px_rgba(0,0,0,0.14)] z-[900] items-center justify-between px-2 rounded-full backdrop-blur-xl">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.path !== null && (pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path)));

        const inner = (
          <>
            {/* nút tròn kiểu pilo — chỉ icon */}
            <span
              className={`w-[32px] h-[32px] rounded-full flex items-center justify-center transition-all duration-300 ${
                isActive
                  ? 'bg-[var(--terminal-accent)] shadow-[0_10px_22px_rgba(var(--terminal-accent-rgb),0.5)] scale-105'
                  : 'bg-[var(--terminal-bg-2)] group-hover:bg-[var(--terminal-panel-2)] group-hover:scale-105'
              }`}
            >
              <Icon size={17} strokeWidth={isActive ? 2.6 : 2.1} className={isActive ? 'text-[var(--terminal-accent-contrast)]' : 'text-[var(--terminal-ink-muted)] group-hover:text-[var(--terminal-ink)]'} />
            </span>
          </>
        );

        return (
          <Link key={item.id} href={item.path} aria-current={isActive ? 'page' : undefined} aria-label={item.label} title={item.label} className="flex h-11 w-11 shrink-0 items-center justify-center group">
            {inner}
          </Link>
        );
      })}
    </div>
  );
};
