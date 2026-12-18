'use client';

import React from 'react';
import { useAppContext } from '@/lib/store';
import { House, Compass, PlayCircle, User } from 'lucide-react';

export const MobileNav = () => {
  const { openSidePanel, setIsStoryModeOpen, userProfile } = useAppContext();

  const base =
    'flex flex-col items-center justify-center gap-1 text-[0.68rem] font-extrabold transition-all py-2 px-3 rounded-[16px] hover:bg-[#e9f1fe]';

  return (
    <nav className="hidden max-lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[380px] h-[68px] bg-white/95 shadow-[0_18px_44px_rgba(43,108,230,0.16)] z-[880] items-center justify-around px-2 rounded-[24px] backdrop-blur-xl">
      <a href="/" className={`${base} text-[var(--terminal-ink-muted)] hover:text-[#3b7bf0]`}>
        <House size={22} className="mb-0.5" />
        <span>Nhà</span>
      </a>
      <a href="#explore-section" className={`${base} text-[var(--terminal-ink-muted)] hover:text-[#3b7bf0]`}>
        <Compass size={22} className="mb-0.5" />
        <span>Khám phá</span>
      </a>
      <div
        className={`${base} text-[var(--terminal-ink-muted)] hover:text-[#3b7bf0] cursor-pointer`}
        onClick={() => setIsStoryModeOpen(true)}
      >
        <PlayCircle size={22} className="mb-0.5" />
        <span>T-Story</span>
      </div>
      <div
        className={`${base} text-[var(--terminal-ink-muted)] hover:text-[#3b7bf0] cursor-pointer`}
        onClick={() => openSidePanel('fav')}
      >
        <div className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center bg-[#e9f1fe] mb-0.5">
          {userProfile?.avatar ? <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={15} className="text-[var(--terminal-ink-muted)]" />}
        </div>
        <span>Cá nhân</span>
      </div>
    </nav>
  );
};
