'use client';

import React from 'react';
import { useAppContext } from '@/lib/store';
import { House, Compass, Music, BookOpen, User } from 'lucide-react';

export const MobileNav = () => {
  const { openSidePanel, userProfile } = useAppContext();

  return (
    <nav className="hidden max-lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[400px] h-[74px] bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_18px_44px_rgba(0,0,0,0.14)] z-[880] items-center justify-around px-4 rounded-full">
      <a href="/" className="flex flex-col items-center gap-1 group">
        <span className="w-[44px] h-[44px] rounded-full bg-[#c6f432] shadow-[0_10px_22px_rgba(198,244,50,0.5)] flex items-center justify-center">
          <House size={19} strokeWidth={2.5} className="text-[#111211]" />
        </span>
        <span className="text-[9px] font-semibold text-[var(--terminal-ink)]">Nhà</span>
      </a>
      <a href="#explore-section" className="flex flex-col items-center gap-1 group">
        <span className="w-[44px] h-[44px] rounded-full bg-[var(--terminal-bg-2)] flex items-center justify-center transition-all group-hover:bg-[var(--terminal-panel-2)]">
          <Compass size={19} className="text-[var(--terminal-ink-muted)] group-hover:text-[var(--terminal-ink)]" />
        </span>
        <span className="text-[9px] font-semibold text-[var(--terminal-ink-muted)]">Khám phá</span>
      </a>
      <a href="/music" className="flex flex-col items-center gap-1 group">
        <span className="w-[44px] h-[44px] rounded-full bg-[var(--terminal-bg-2)] flex items-center justify-center transition-all group-hover:bg-[var(--terminal-panel-2)]">
          <Music size={19} className="text-[var(--terminal-ink-muted)] group-hover:text-[var(--terminal-ink)]" />
        </span>
        <span className="text-[9px] font-semibold text-[var(--terminal-ink-muted)]">Nhạc</span>
      </a>
      <a href="/novel" className="flex flex-col items-center gap-1 group">
        <span className="w-[44px] h-[44px] rounded-full bg-[var(--terminal-bg-2)] flex items-center justify-center transition-all group-hover:bg-[var(--terminal-panel-2)]">
          <BookOpen size={19} className="text-[var(--terminal-ink-muted)] group-hover:text-[var(--terminal-ink)]" />
        </span>
        <span className="text-[9px] font-semibold text-[var(--terminal-ink-muted)]">Tiểu thuyết</span>
      </a>
      <div className="flex flex-col items-center gap-1 cursor-pointer group" onClick={() => openSidePanel('fav')}>
        <span className="w-[44px] h-[44px] rounded-full bg-[var(--terminal-bg-2)] flex items-center justify-center overflow-hidden transition-all group-hover:bg-[var(--terminal-panel-2)]">
          {userProfile?.avatar ? <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={17} className="text-[var(--terminal-ink-muted)]" />}
        </span>
        <span className="text-[9px] font-semibold text-[var(--terminal-ink-muted)]">Cá nhân</span>
      </div>
    </nav>
  );
};
