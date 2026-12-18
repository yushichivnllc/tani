'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ChevronLeft, ChevronRight, Star, Calendar } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { fetchHome, getApiItems, isApiSuccess, normalizeMovies, onImgError } from '@/lib/api';

export const HeroCarousel = () => {
 const { setCurrentMovieSlug } = useAppContext();
 const [movies, setMovies] = useState<any[]>([]);
 const scrollRef = useRef<HTMLDivElement>(null);
 const [canScrollLeft, setCanScrollLeft] = useState(false);
 const [canScrollRight, setCanScrollRight] = useState(true);
 const [isDragging, setIsDragging] = useState(false);
 const [startX, setStartX] = useState(0);
 const [scrollLeft, setScrollLeft] = useState(0);

 useEffect(() => {
 fetchHome(1)
 .then(data => {
 const items = getApiItems(data);
 if (isApiSuccess(data) && items.length > 0) {
 setMovies(normalizeMovies(items).slice(0, 12));
 }
 })
 .catch(console.error);
 }, []);

 const checkScroll = useCallback(() => {
 const el = scrollRef.current;
 if (!el) return;
 setCanScrollLeft(el.scrollLeft > 10);
 setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
 }, []);

 useEffect(() => {
 const el = scrollRef.current;
 if (!el) return;
 el.addEventListener('scroll', checkScroll, { passive: true });
 checkScroll();
 return () => el.removeEventListener('scroll', checkScroll);
 }, [movies, checkScroll]);

 const scroll = (direction: 'left' | 'right') => {
 const el = scrollRef.current;
 if (!el) return;
 const cardWidth = el.querySelector('.movie-card')?.clientWidth || 200;
 const scrollAmount = cardWidth * 2 + 24;
 el.scrollBy({
 left: direction === 'left' ? -scrollAmount : scrollAmount,
 behavior: 'smooth'
 });
 };

 // Mouse drag to scroll
 const handleMouseDown = (e: React.MouseEvent) => {
 setIsDragging(true);
 setStartX(e.pageX - (scrollRef.current?.offsetLeft || 0));
 setScrollLeft(scrollRef.current?.scrollLeft || 0);
 };
 const handleMouseMove = (e: React.MouseEvent) => {
 if (!isDragging) return;
 e.preventDefault();
 const x = e.pageX - (scrollRef.current?.offsetLeft || 0);
 const walk = (x - startX) * 1.5;
 if (scrollRef.current) scrollRef.current.scrollLeft = scrollLeft - walk;
 };
 const handleMouseUp = () => setIsDragging(false);

 if (movies.length === 0) return null;

 return (
 <div className="relative w-full py-6 md:py-10 flex flex-col items-center rounded-[28px] border-2 border-white bg-white/85 shadow-[0_18px_40px_rgba(18,89,72,0.12)]">
 {/* Header */}
 <div className="text-center mb-5 md:mb-8 z-10 w-full px-4 border-b border-[#2eb35f]/12 pb-4">
 <h2 className="text-[#1e9e5b] font-mono font-black text-sm md:text-2xl tracking-[0.25em] uppercase">
 [ DÒNG CHẢY PHIM MỚI ]
 </h2>
 <h1 className="text-[#123b32] font-mono font-black text-[1.8rem] md:text-5xl tracking-wider uppercase mt-2">
 [ TUYỆT PHẨM 2026 ]
 </h1>
 <p className="font-hand text-[1.35rem] md:text-[1.7rem] text-[#2c93b8] mt-1">xem phim hay · bắt đầu từ một tập!</p>
 </div>

 {/* Horizontal scroll container */}
 <div className="relative w-full group/carousel">
 {/* Left arrow */}
 <button
 onClick={() => scroll('left')}
 className={`absolute left-1 md:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center border border-[#2eb35f]/25 shadow-[0_0_20px_rgba(46,179,95,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-[#2eb35f]/50 ${canScrollLeft ? 'opacity-0 group-hover/carousel:opacity-100' : 'opacity-0 pointer-events-none'}`}
 >
 <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 text-[#1e9e5b]" />
 </button>

 {/* Right arrow */}
 <button
 onClick={() => scroll('right')}
 className={`absolute right-1 md:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center border border-[#2eb35f]/25 shadow-[0_0_20px_rgba(46,179,95,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-[#2eb35f]/50 ${canScrollRight ? 'opacity-0 group-hover/carousel:opacity-100' : 'opacity-0 pointer-events-none'}`}
 >
 <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-[#1e9e5b]" />
 </button>

 <div className={`absolute left-0 top-0 bottom-0 w-2 border-r border-[#2eb35f]/10 bg-transparent z-10 pointer-events-none transition-opacity duration-300 ${canScrollLeft ? 'opacity-100' : 'opacity-0'}`} />
 <div className={`absolute right-0 top-0 bottom-0 w-2 border-l border-[#2eb35f]/10 bg-transparent z-10 pointer-events-none transition-opacity duration-300 ${canScrollRight ? 'opacity-100' : 'opacity-0'}`} />

 {/* Scrollable cards */}
 <div
 ref={scrollRef}
 className="flex gap-3 md:gap-5 overflow-x-auto scrollbar-hide px-6 md:px-12 py-2 scroll-smooth"
 style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
 onMouseDown={handleMouseDown}
 onMouseMove={handleMouseMove}
 onMouseUp={handleMouseUp}
 onMouseLeave={handleMouseUp}
 >
 {movies.map((movie) => (
 <div
 key={movie.slug}
 className="movie-card flex-shrink-0 w-[140px] md:w-[200px] group cursor-pointer"
 onClick={() => {
 setCurrentMovieSlug(movie.slug);
 window.scrollTo({ top: 0, behavior: 'smooth' });
 }}
 >
 <div
 className="relative aspect-[2/3] overflow-hidden border-2 border-white rounded-[20px] shadow-[0_16px_32px_rgba(18,89,72,0.12)] transition-all duration-400 ease-out group-hover:scale-[1.04] group-hover:shadow-[0_18px_30px_rgba(46,179,95,0.08)]"
 >
 <img
 src={movie.poster_url || movie.thumb_url}
 alt={movie.name}
 onError={onImgError}
 className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
 draggable={false}
 loading="lazy"
 />
 
 {/* gradient scrim for readability */}
 <div className="absolute inset-0 bg-gradient-to-t from-[#123b32]/95 via-[#123b32]/15 to-transparent opacity-95" />

 <div className="absolute inset-0 bg-[#2eb35f]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

 <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
 <div className="w-11 h-11 md:w-14 md:h-14 bg-white/92 rounded-full border-2 border-white shadow-[0_10px_22px_rgba(18,89,72,0.22)] flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300">
 <Play className="text-[#2eb35f] ml-0.5 w-5 h-5 md:w-6 md:h-6" fill="currentColor" />
 </div>
 </div>

 {/* rating + year chips */}
 <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
 {movie.tmdb?.vote_average ? (
 <span className="flex items-center gap-1 bg-white/92 border-2 border-white text-[#1e9e5b] text-[0.62rem] font-black px-2 py-1 rounded-full font-mono shadow-[0_4px_10px_rgba(18,89,72,0.16)]">
 <Star size={9} className="fill-[#2eb35f]" /> {Number(movie.tmdb.vote_average).toFixed(1)}
 </span>
 ) : <span />}
 {movie.year ? (
 <span className="flex items-center gap-1 bg-white/92 border-2 border-white text-[#123b32] text-[0.62rem] font-black px-2 py-1 rounded-full font-mono shadow-[0_4px_10px_rgba(18,89,72,0.16)]">
 <Calendar size={9} /> {movie.year}
 </span>
 ) : null}
 </div>

 <div className="absolute bottom-0 left-0 right-0 p-3">
 <h3 className="text-white font-black font-mono uppercase text-[0.8rem] md:text-[0.95rem] leading-tight line-clamp-1">
 {movie.name}
 </h3>
 <div className="flex items-center gap-1.5 mt-1">
 <span className="text-[#8ce9b4] font-mono font-bold text-[0.62rem] md:text-[0.68rem] uppercase tracking-wider truncate">
 {movie.episode_current || movie.lang || ''}
 </span>
 </div>
 </div>
 </div>
 </div>
 ))}
 </div>
 </div>
 </div>
 );
};
