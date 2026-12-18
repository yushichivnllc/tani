'use client';

import React from 'react';
import { useAppContext } from '@/lib/store';
import { House, Compass, PlayCircle, Heart, History, Download, Moon, Sun, User, ChevronRight, MessageSquareText } from 'lucide-react';

export const Sidebar = () => {
  const { toggleTheme, theme, openSidePanel, userProfile, setIsStoryModeOpen } = useAppContext();

  return (
    <aside className="fixed top-0 left-0 w-[100px] h-screen bg-white/75 backdrop-blur-xl flex flex-col py-8 z-50 items-center border-r border-[#2eb35f]/15 transition-transform duration-300 max-lg:-translate-x-full shadow-[10px_0_32px_rgba(18,89,72,0.10)]">
      <div className="flex flex-col gap-4 flex-1 w-full items-center">
        <a href="/" className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] text-[#1e9e5b] transition-all cursor-pointer hover:scale-105">
          <House size={24} />
        </a>
        <a href="#explore-section" className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] text-[#2c93b8] transition-all cursor-pointer hover:scale-105">
          <Compass size={24} />
        </a>
        <a href="/chat" title="Chat Chung" className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] border border-[#2eb35f]/35 text-[#1e9e5b] transition-all cursor-pointer hover:scale-105">
          <MessageSquareText size={24} />
        </a>
        <button className="hidden pixel-button items-center justify-center w-14 h-14 rounded-[20px] text-[#1e9e5b] transition-all cursor-pointer hover:scale-105" onClick={() => setIsStoryModeOpen(true)}>
          <PlayCircle size={24} />
        </button>
        <button
          className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] text-[#c98a2e] transition-all cursor-pointer hover:scale-105"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ đêm'}
        >
          {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
        </button>
      </div>

      <div className="flex flex-col gap-4 w-full items-center mt-8">
        <button className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] text-[#e879b8] transition-all cursor-pointer hover:scale-105" onClick={() => openSidePanel('fav')}>
          <Heart size={24} />
        </button>
        <button className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] text-[#2c93b8] transition-all cursor-pointer hover:scale-105" onClick={() => openSidePanel('history')}>
          <History size={24} />
        </button>
        <button className="pixel-button flex items-center justify-center w-14 h-14 rounded-[20px] text-[#7d68d6] transition-all cursor-pointer hover:scale-105" onClick={() => openSidePanel('download')}>
          <Download size={24} />
        </button>
      </div>

      <div className="mt-auto flex items-center justify-center w-14 h-14 bg-transparent cursor-pointer transition-all" onClick={() => openSidePanel('fav')}>
        <div className="w-11 h-11 rounded-[16px] border-2 border-white bg-[#e2f5ea] shadow-[0_8px_16px_rgba(18,89,72,0.14)] hover:translate-y-[-2px] flex items-center justify-center text-[#1e9e5b] text-xl overflow-hidden transition-all">
          {userProfile?.avatar ? <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User size={20} />}
        </div>
      </div>
    </aside>
  );
};
