'use client';

import React from 'react';
import { Play } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { resolveImage, FALLBACK_POSTER, onImgError } from '@/lib/api';
import { ButterflyDoodle } from '@/components/Doodles';

export const ContinueWatching = () => {
 const { history, setCurrentMovieSlug } = useAppContext();

 if (!history || history.length === 0) {
 return null;
 }

 // Filter out completed items and show up to 5 recent items
 const recentHistory = history.filter(item => (item.progress || 0) < 100).slice(0, 5);

 if (recentHistory.length === 0) {
 return null;
 }

 return (
 <section className="mt-6 p-6 max-md:p-4 border-2 border-white rounded-[28px] w-full overflow-hidden bg-white/85 shadow-[0_18px_42px_rgba(18,89,72,0.12)] relative">
 <ButterflyDoodle size={38} className="absolute -top-3 right-8 doodle-float opacity-90 hidden md:block" />
 <h2 className="text-[1.5rem] md:text-[1.8rem] font-black text-[#123b32] tracking-tight uppercase font-mono mb-1 flex items-center justify-between">
 [ CONTINUE WATCHING ] <span className="text-[0.8rem] text-[#1e9e5b] font-bold cursor-pointer hover:underline flex items-center gap-1 md:hidden">VIEW ALL <span className="text-[0.6rem]\">▶</span></span>
 </h2>
 <p className="font-hand text-[1.25rem] text-[#2c93b8] mb-4 -mt-1">xem tiếp từ chỗ dừng lại nhé!</p>
 
 <div className="flex gap-4 md:gap-6 overflow-x-auto pb-6 pt-2 snap-x snap-mandatory scrollbar-none scroll-smooth px-1">
 {recentHistory.map((item, idx) => (
 <div 
 key={`${item.slug}-${idx}`}
 className="snap-start shrink-0 w-[260px] md:w-[320px] overflow-hidden transition-all cursor-pointer flex flex-col relative group select-none rounded-[22px] border-2 border-white bg-white shadow-[0_14px_30px_rgba(18,89,72,0.12)] hover:-translate-y-1.5 hover:shadow-[0_22px_44px_rgba(46,179,95,0.20)]"
 onClick={() => {
 setCurrentMovieSlug(item.slug);
 window.scrollTo({ top: 0, behavior: 'smooth' });
 }}
 >
 <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#d5ede7] border-b border-[#2eb35f]/10">
 <img 
 src={item.snapshot || resolveImage(item.thumb_url) || FALLBACK_POSTER} 
 alt={item.name} 
 className="w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.25,0.8,0.25,1)] group-hover:scale-110" 
 onError={(e) => { 
 const img = e.currentTarget;
 if (!img.dataset.fallback && item.thumb_url && img.src !== resolveImage(item.thumb_url)) {
 img.dataset.fallback = '1';
 img.src = resolveImage(item.thumb_url) || FALLBACK_POSTER;
 } else {
 onImgError(e);
 }
 }} 
 />
 
 <div className="absolute inset-0 bg-[#2eb35f]/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100 z-10 pointer-events-none"></div>
 
 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-75 group-hover:scale-100 z-[20] opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
 <div className="w-12 h-12 bg-white/92 rounded-full flex items-center justify-center border-2 border-white shadow-[0_10px_24px_rgba(18,89,72,0.22)]">
 <Play size={20} className="fill-[#2eb35f] text-[#2eb35f] ml-0.5" />
 </div>
 </div>
 
 <div className="absolute bottom-0 left-0 w-full h-1.5 bg-[#123b32]/25 z-20">
 <div 
 className="h-full bg-[#2eb35f] rounded-r-full" 
 style={{ width: `${item.progress || 0}%` }}
 ></div>
 </div>
 </div>
 
 <div className="w-full p-3 bg-white flex flex-col z-10">
 <div className="text-[1rem] md:text-[1.05rem] font-black text-[#123b32] leading-tight line-clamp-1 uppercase tracking-wide">
 {item.name}
 </div>
 <div className="text-[0.8rem] text-[#5c8a7c] mt-1 font-bold flex items-center gap-2 font-mono">
 <span className="text-[#1e9e5b] bg-[#eafaf1] px-2 py-0.5 rounded-full">[ EP {item.epName} ]</span>
 <span className="w-1 h-1 bg-[#2eb35f]/50 rounded-full"></span>
 <span>{item.progress ? `${Math.round(item.progress)}%` : '0%'}</span>
 </div>
 </div>
 </div>
 ))}
 </div>
 </section>
 );
};
