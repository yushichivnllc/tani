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
import { StoryModal } from '@/components/StoryModal';
import { NotificationModal } from '@/components/NotificationModal';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';
import { fetchHome, fetchMovies, getApiItems, isApiSuccess } from '@/lib/api';

const MainContent = () => {
 const { theme, currentMovieSlug, setCurrentMovieSlug } = useAppContext();

 useEffect(() => {
 if (!currentMovieSlug) {
 // Phim nổi bật = mới cập nhật nhất từ KKPhim, fallback: hoạt hình
 fetchHome(1)
 .then(data => {
 const items = getApiItems(data);
 if (isApiSuccess(data) && items.length > 0) {
 setCurrentMovieSlug(items[0].slug);
 } else {
 return fetchMovies('hoat-hinh', 1).then(fallback => {
 const fallbackItems = getApiItems(fallback);
 if (isApiSuccess(fallback) && fallbackItems.length > 0) {
 setCurrentMovieSlug(fallbackItems[0].slug);
 }
 });
 }
 })
 .catch(() => {});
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
 <StoryModal />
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
