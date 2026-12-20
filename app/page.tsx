'use client';

import React, { useEffect, Suspense } from 'react';
import { useAppContext } from '@/lib/store';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { HeroPlayer } from '@/components/HeroPlayer';
import { HeroCarousel } from '@/components/HeroCarousel';
import { ContinueWatching } from '@/components/ContinueWatching';
import { ExploreSection } from '@/components/ExploreSection';
import { SidePanel } from '@/components/SidePanel';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ScanModal } from '@/components/ScanModal';
import { NotificationModal } from '@/components/NotificationModal';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';

const MainContent = () => {
 const { theme, currentMovieSlug, setCurrentMovieSlug } = useAppContext();

 useEffect(() => {
 if (!currentMovieSlug) {
 // Phim mặc định: Đảo Hải Tặc (One Piece)
 setCurrentMovieSlug('dao-hai-tac');
 }
 }, [currentMovieSlug, setCurrentMovieSlug]);

  return (
  <div className="min-h-screen w-full flex opacity-100 transition-opacity duration-500 bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] font-sans">
  <Sidebar />
  <main className="ml-[104px] max-lg:ml-0 flex-1 flex flex-col min-h-screen relative w-[calc(100%-104px)] max-lg:w-full max-lg:pb-[110px] overflow-x-hidden bg-[var(--terminal-radial)]">
 <Header />
 <div className="pt-[104px] md:px-12 lg:px-16 pb-24 max-w-[1560px] mx-auto flex flex-col gap-12 w-full max-md:pt-[86px] max-md:px-4 max-md:pb-[100px] max-md:gap-10 overflow-x-hidden">
 <HeroPlayer />
 <HeroCarousel />
 <ContinueWatching />
 <ExploreSection />
 </div>
 </main>
 <BottomNav />
 <SidePanel />
 <WatchPartyPanel />
 <OnboardingModal />
 <ScanModal />
 <NotificationModal />
 </div>
 );
};

export default function Page() {
  return (
  <Suspense fallback={<div className="min-h-screen w-full bg-[var(--terminal-bg)]"></div>}>
  <MainContent />
  </Suspense>
  );
}
