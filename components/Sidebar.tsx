'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Compass, Images, Music, BookOpen, Trophy, Heart, History, Download, Moon, Sun, User } from 'lucide-react';
import { useAppContext } from '@/lib/store';

const NAV_ITEMS = [
  { id: 'home',     icon: House,             href: '/',          label: 'Trang chủ', tile: 'tile-blue'   },
  { id: 'explore',  icon: Compass,           href: '/#explore-section', label: 'Khám phá', tile: 'tile-teal'   },
  { id: 'images',   icon: Images,            href: '/images',    label: 'Thư viện ảnh', tile: 'tile-orange' },
  { id: 'music',    icon: Music,             href: '/music',     label: 'Nhạc karaoke', tile: 'tile-purple' },
  { id: 'ranking',  icon: Trophy,            href: '/ranking',   label: 'Xếp hạng', tile: 'tile-teal' },
  { id: 'novel',    icon: BookOpen,          href: '/novel',     label: 'Tiểu thuyết', tile: 'tile-green'  },
];

const PERSONAL_ITEMS = [
  { id: 'fav',     icon: Heart,    label: 'Yêu thích', tile: 'tile-pink',   panel: 'fav'     },
  { id: 'history', icon: History,  label: 'Lịch sử',    tile: 'tile-yellow', panel: 'history' },
  { id: 'download',icon: Download, label: 'Tải về',     tile: 'tile-navy',   panel: 'download' },
];

export const Sidebar = () => {
  const { toggleTheme, theme, openSidePanel, userProfile } = useAppContext();
  const pathname = usePathname();

  return (
    <aside className="site-sidebar fixed top-0 left-0 w-[104px] h-screen flex flex-col py-5 z-50 items-center max-lg:-translate-x-full transition-transform duration-300">
      {/* logo */}
      <Link href="/" className="site-sidebar-logo w-12 h-12 rounded-[16px] bg-[#171716] text-white flex items-center justify-center font-black text-xl shadow-[0_12px_28px_rgba(0,0,0,0.25)] mb-5">
        t
      </Link>

      <div className="flex-1 w-full overflow-y-auto flex flex-col items-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {/* điều hướng chính — tile gradient như app mobile */}
      <nav className="flex flex-col gap-3.5 items-center">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const base = item.href.split('#')[0] || '/';
          const isActive = item.id !== 'explore' && (base === '/' ? pathname === '/' : pathname.startsWith(base));
          return (
            <Link key={item.id} href={item.href} aria-current={isActive ? 'page' : undefined} className="flex flex-col items-center gap-1.5 group">
              <span className={`tile ${item.tile} w-[52px] h-[52px] ${isActive ? 'ring-2 ring-[#111211]/70 scale-105' : 'opacity-80 group-hover:opacity-100'}`}>
                <Icon size={22} strokeWidth={2.4} />
              </span>
              <span className={`text-[10px] tracking-wide ${isActive ? 'font-extrabold text-[var(--terminal-ink)]' : 'font-bold text-[var(--terminal-ink-muted)]'}`}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="w-10 h-px bg-[var(--terminal-border-strong)] my-4"></div>

      {/* bộ sưu tập cá nhân */}
      <div className="flex flex-col gap-3.5 items-center">
        {PERSONAL_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} onClick={() => openSidePanel(item.panel as 'fav' | 'history' | 'download')} className="flex flex-col items-center gap-1.5 cursor-pointer group">
              <span className={`tile ${item.tile} w-[52px] h-[52px] opacity-80 group-hover:opacity-100`}>
                <Icon size={22} strokeWidth={2.4} />
              </span>
              <span className="text-[10px] font-extrabold text-[var(--terminal-ink-muted)] tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </div>
      </div>

      {/* chân sidebar: theme + avatar */}
      <div className="mt-auto flex flex-col items-center gap-3">
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ đêm'}
          className="w-11 h-11 rounded-full bg-[var(--terminal-panel)] shadow-[0_10px_24px_rgba(0,0,0,0.14)] flex items-center justify-center text-[var(--terminal-ink)] hover:-translate-y-0.5 transition-transform cursor-pointer"
        >
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <button onClick={() => openSidePanel('fav')} className="w-11 h-11 rounded-full overflow-hidden shadow-[0_10px_24px_rgba(0,0,0,0.14)] bg-[var(--terminal-panel)] flex items-center justify-center text-[var(--terminal-ink-muted)] cursor-pointer hover:-translate-y-0.5 transition-transform">
          {userProfile?.avatar ? <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={19} />}
        </button>
      </div>
    </aside>
  );
};
