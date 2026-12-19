'use client';

import React from 'react';
import { useAppContext } from '@/lib/store';
import { House, Compass, PlayCircle, User } from 'lucide-react';

export const MobileNav = () => {
  const { openSidePanel, setIsStoryModeOpen, userProfile } = useAppContext();

  return (
    <nav className="hidden max-lg:flex fixed bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-[400px] h-[74px] bg-white shadow-[0_18px_44px_rgba(0,0,0,0.14)] z-[880] items-center justify-around px-4 rounded-full">
      <a href="/" className="flex flex-col items-center gap-1 group">
        <span className="w-[44px] h-[44px] rounded-full bg-[#c6f432] shadow-[0_10px_22px_rgba(198,244,50,0.5)] flex items-center justify-center">
          <House size={19} strokeWidth={2.5} className="text-[#111211]" />
        </span>
        <span className="text-[9px] font-semibold text-[#111211]">Nhà</span>
      </a>
      <a href="#explore-section" className="flex flex-col items-center gap-1 group">
        <span className="w-[44px] h-[44px] rounded-full bg-[#efefea] flex items-center justify-center transition-all group-hover:bg-[#e4e4dd]">
          <Compass size={19} className="text-[#8a8a84] group-hover:text-[#111211]" />
        </span>
        <span className="text-[9px] font-semibold text-[#8a8a84]">Khám phá</span>
      </a>
      <div className="flex flex-col items-center gap-1 cursor-pointer group" onClick={() => setIsStoryModeOpen(true)}>
        <span className="w-[44px] h-[44px] rounded-full bg-[#efefea] flex items-center justify-center transition-all group-hover:bg-[#e4e4dd]">
          <PlayCircle size={19} className="text-[#8a8a84] group-hover:text-[#111211]" />
        </span>
        <span className="text-[9px] font-semibold text-[#8a8a84]">T-Story</span>
      </div>
      <div className="flex flex-col items-center gap-1 cursor-pointer group" onClick={() => openSidePanel('fav')}>
        <span className="w-[44px] h-[44px] rounded-full bg-[#efefea] flex items-center justify-center overflow-hidden transition-all group-hover:bg-[#e4e4dd]">
          {userProfile?.avatar ? <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={17} className="text-[#8a8a84]" />}
        </span>
        <span className="text-[9px] font-semibold text-[#8a8a84]">Cá nhân</span>
      </div>
    </nav>
  );
};
