'use client';

import React from 'react';
import { useAppContext } from '@/lib/store';
import { House, Compass, PlayCircle, User } from 'lucide-react';

export const MobileNav = () => {
  const { openSidePanel, setIsStoryModeOpen, userProfile } = useAppContext();

  const base =
    'flex flex-col items-center justify-center gap-1 text-[0.66rem] font-extrabold transition-all py-2 px-3 rounded-[16px]';

  return (
    <nav className="hidden max-lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[400px] h-[70px] bg-[#223020] shadow-[0_18px_44px_rgba(34,48,32,0.4)] z-[880] items-center justify-around px-2 rounded-[22px]">
      <a href="/" className={`${base} text-white/60 hover:text-[#6fe07a]`}>
        <House size={21} className="mb-0.5" />
        <span>Nhà</span>
      </a>
      <a href="#explore-section" className={`${base} text-white/60 hover:text-[#6fe07a]`}>
        <Compass size={21} className="mb-0.5" />
        <span>Khám phá</span>
      </a>
      <div
        className={`${base} text-white/60 hover:text-[#6fe07a] cursor-pointer`}
        onClick={() => setIsStoryModeOpen(true)}
      >
        <PlayCircle size={21} className="mb-0.5" />
        <span>T-Story</span>
      </div>
      <div
        className={`${base} text-white/60 hover:text-[#6fe07a] cursor-pointer`}
        onClick={() => openSidePanel('fav')}
      >
        <div className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center bg-white/15 mb-0.5">
          {userProfile?.avatar ? <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={14} className="text-white/70" />}
        </div>
        <span>Cá nhân</span>
      </div>
    </nav>
  );
};
