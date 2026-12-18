'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Loader2, Heart, Star } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { fetchMoviesByGenre, getApiItems, isApiSuccess, normalizeMovies, onImgError } from '@/lib/api';

const ALL_GENRES = [
 { name: 'Hành Động', slug: 'hanh-dong' }, { name: 'Tình Cảm', slug: 'tinh-cam' },
 { name: 'Hài Hước', slug: 'hai-huoc' }, { name: 'Cổ Trang', slug: 'co-trang' },
 { name: 'Tâm Lý', slug: 'tam-ly' }, { name: 'Hình Sự', slug: 'hinh-su' },
 { name: 'Chiến Tranh', slug: 'chien-tranh' }, { name: 'Thể Thao', slug: 'the-thao' },
 { name: 'Võ Thuật', slug: 'vo-thuat' }, { name: 'Viễn Tưởng', slug: 'vien-tuong' },
 { name: 'Phiêu Lưu', slug: 'phieu-luu' }, { name: 'Khoa Học', slug: 'khoa-hoc' },
 { name: 'Kinh Dị', slug: 'kinh-di' }, { name: 'Âm Nhạc', slug: 'am-nhac' },
 { name: 'Thần Thoại', slug: 'than-thoai' }, { name: 'Tài Liệu', slug: 'tai-lieu' },
 { name: 'Gia Đình', slug: 'gia-dinh' }, { name: 'Chính kịch', slug: 'chinh-kich' },
 { name: 'Bí ẩn', slug: 'bi-an' }, { name: 'Học Đường', slug: 'hoc-duong' },
 { name: 'Kinh Điển', slug: 'kinh-dien' }, { name: 'Phim 18+', slug: 'phim-18' },
 { name: 'Short Drama', slug: 'short-drama' }
];

export const MovieCard = ({ item, onClick }: { item: any, onClick: () => void }) => {
 const { favorites, toggleFavorite } = useAppContext();
 const [isImgLoaded, setIsImgLoaded] = useState(false);
 const isLiked = favorites.some((f: any) => f.slug === item.slug);
 const rating = item.tmdb?.vote_average || item.imdb?.vote_average;

 return (
 <div 
 className="overflow-hidden transition-all cursor-pointer flex flex-col relative group select-none rounded-[24px] border border-[#7ef7c7]/15 bg-[#091613] shadow-[0_18px_34px_rgba(0,0,0,0.22)] hover:-translate-y-1.5 hover:shadow-[0_22px_44px_rgba(126,247,199,0.12)] hover:border-[#7ef7c7]/35 duration-300" 
 onClick={onClick}
 >
 <div className="relative w-full aspect-[4/5] md:aspect-[3/4] overflow-hidden bg-[#07130f] border-b border-[#7ef7c7]/10">
 
 <div className="absolute top-2.5 left-2.5 z-[15] pointer-events-none flex flex-col items-start gap-1.5">
 <span className="bg-[#07130f]/95 border border-[#7ef7c7]/30 text-[#7ef7c7] text-[0.6rem] font-bold px-1.5 py-0.5 uppercase tracking-wider font-mono rounded-full">[ {item.quality || 'HD'} ]</span>
 {rating ? (
 <span className="flex items-center gap-1 bg-[#07130f]/90 border border-[#7ef7c7]/25 text-[#ebfff9] text-[0.6rem] font-bold px-1.5 py-0.5 rounded-full font-mono">
 <Star size={9} className="fill-[#7ef7c7] text-[#7ef7c7]" /> {Number(rating).toFixed(1)}
 </span>
 ) : null}
 </div>
 {item.year ? (
 <div className="absolute top-2.5 right-2.5 z-[15] pointer-events-none">
 <span className="bg-[#07130f]/90 border border-[#7ef7c7]/25 text-[#ebfff9] text-[0.62rem] font-black px-2 py-1 rounded-full font-mono">{item.year}</span>
 </div>
 ) : null}

 <div className="absolute inset-0 bg-[#7ef7c7]/12 z-[10] opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none"></div>
 
 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[20] opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100 pointer-events-none">
 <div className="w-12 h-12 bg-[#07130f] rounded-full flex items-center justify-center border border-[#7ef7c7]/40 shadow-[0_0_24px_rgba(126,247,199,0.18)]">
 <Play size={20} className="fill-[#7ef7c7] text-[#7ef7c7] ml-0.5" />
 </div>
 </div>

 <button 
 className={`absolute bottom-3 right-3 z-[25] scale-90 md:scale-100 transition-all duration-300 w-8 h-8 rounded-full border border-[#7ef7c7]/30 flex items-center justify-center bg-[#07130f]/80 cursor-pointer opacity-0 group-hover:opacity-100 ${isLiked ? 'text-[#7ef7c7] opacity-100' : 'text-[#9abeb2] hover:text-[#7ef7c7]'}`}
 onClick={(e) => {
 e.stopPropagation();
 toggleFavorite(item);
 }}
 title={isLiked ? "Bỏ Lưu" : "Lưu Phim"}
 >
 <Heart size={16} className={isLiked ? "fill-[#7ef7c7]" : ""} />
 </button>

 {!isImgLoaded && (
 <div className="absolute inset-0 bg-[linear-gradient(110deg,#07130f_20%,#0f2620_40%,#07130f_60%)] bg-[length:200%_100%] animate-[shimmer_1.4s_ease-in-out_infinite] z-[1]" />
 )}

 <img 
 src={item.poster_url || item.thumb_url} 
 alt={item.name} 
 loading="lazy"
 onLoad={() => setIsImgLoaded(true)}
 className={`w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110 relative z-[2] ${isImgLoaded ? 'opacity-100' : 'opacity-0'}`} 
 onError={(e) => { 
 onImgError(e);
 setIsImgLoaded(true);
 }} 
 />
 </div>
 <div className="w-full p-3 flex flex-col gap-1 bg-[#091613] border-t border-[#7ef7c7]/10">
 <h3 className="text-[#ebfff9] font-black text-[0.92rem] leading-tight line-clamp-1 uppercase tracking-[0.08em]">{item.name}</h3>
 <div className="flex items-center justify-between text-[0.7rem] font-bold text-[#9abeb2] font-mono gap-2">
 <span className="truncate text-[#7ef7c7]">{item.episode_current || item.lang || item.origin_name || ''}</span>
 {item.time ? <span className="whitespace-nowrap text-[0.65rem]">{item.time}</span> : null}
 </div>
 </div>
 </div>
 );
};

export const MovieCardSkeleton = () => {
 return (
 <div className="bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_10px_30px_rgba(0,0,0,0.18)] rounded-[24px] flex flex-col relative w-full overflow-hidden">
 <div className="w-full aspect-[4/5] md:aspect-[3/4] bg-[linear-gradient(110deg,var(--terminal-bg-2)_20%,var(--terminal-border-soft)_40%,var(--terminal-bg-2)_60%)] bg-[length:200%_100%] animate-[shimmer_1.4s_ease-in-out_infinite]" />
 <div className="p-3 flex flex-col gap-2">
 <div className="h-3.5 w-4/5 rounded-full bg-[linear-gradient(110deg,var(--terminal-bg-2)_20%,var(--terminal-border-soft)_40%,var(--terminal-bg-2)_60%)] bg-[length:200%_100%] animate-[shimmer_1.4s_ease-in-out_infinite]" />
 <div className="h-3 w-2/5 rounded-full bg-[linear-gradient(110deg,var(--terminal-bg-2)_20%,var(--terminal-border-soft)_40%,var(--terminal-bg-2)_60%)] bg-[length:200%_100%] animate-[shimmer_1.4s_ease-in-out_infinite]" />
 </div>
 </div>
 );
};

export const ExploreSection = () => {
 const { preferences, setCurrentMovieSlug } = useAppContext();
 const [currentTabSlug, setCurrentTabSlug] = useState('');
 const [movies, setMovies] = useState<any[]>([]);
 const [apiPage, setApiPage] = useState(1);
 const [isFetching, setIsFetching] = useState(false);
 const [hasMoreData, setHasMoreData] = useState(true);
 const observerTarget = useRef(null);

 const sortedGenres = [...ALL_GENRES].sort((a, b) => (preferences.includes(b.slug) ? 1 : 0) - (preferences.includes(a.slug) ? 1 : 0));

 useEffect(() => {
 if (preferences.length > 0 && !currentTabSlug) {
 setCurrentTabSlug(preferences[0]);
 } else if (!currentTabSlug) {
 setCurrentTabSlug(ALL_GENRES[0].slug);
 }
 }, [preferences]);

 const fetchMoreData = useCallback(async () => {
 if (isFetching || !hasMoreData || !currentTabSlug) return;
 setIsFetching(true);
 try {
 const data = await fetchMoviesByGenre(currentTabSlug, apiPage);
 const items = getApiItems(data);
 if (isApiSuccess(data) && items.length > 0) {
 setMovies(prev => [...prev, ...normalizeMovies(items)]);
 setApiPage(prev => prev + 1);
 } else {
 setHasMoreData(false);
 }
 } catch (error) {
 console.error(error);
 } finally {
 setIsFetching(false);
 }
 }, [currentTabSlug, apiPage, isFetching, hasMoreData]);

 useEffect(() => {
 if (currentTabSlug) {
 setMovies([]);
 setApiPage(1);
 setHasMoreData(true);
 fetchMoreData();
 }
 }, [currentTabSlug]);

 useEffect(() => {
 const observer = new IntersectionObserver(
 entries => {
 if (entries[0].isIntersecting) {
 fetchMoreData();
 }
 },
 { rootMargin: '0px 0px 800px 0px' }
 );

 if (observerTarget.current) {
 observer.observe(observerTarget.current);
 }

 return () => {
 if (observerTarget.current) {
 observer.unobserve(observerTarget.current);
 }
 };
 }, [fetchMoreData]);

 const handleTabClick = (slug: string) => {
 setCurrentTabSlug(slug);
 };

 return (
 <section id="explore-section" className="mt-6 p-6 max-md:p-4 border border-[#7ef7c7]/12 rounded-[30px] shadow-[0_24px_60px_rgba(0,0,0,0.22)] bg-[linear-gradient(180deg,rgba(8,17,15,0.96),rgba(11,20,18,0.9))]">
 <div className="flex items-center justify-between mb-4">
 <h2 className="text-[1.3rem] md:text-[1.7rem] font-black text-[#ebfff9] tracking-[0.08em] uppercase font-mono">Explore</h2>
 <span className="pixel-badge text-[0.7rem] cursor-pointer hover:translate-y-[-1px] transition-transform">View all <span className="text-[0.6rem]">→</span></span>
 </div>
 
 <div className="flex gap-3 overflow-x-auto pb-4 mb-6 scrollbar-none px-1">
 {sortedGenres.map(g => (
 <button 
 key={g.slug}
 className={`px-4 py-2 rounded-full border text-[0.78rem] whitespace-nowrap transition-all uppercase tracking-[0.12em] font-mono ${currentTabSlug === g.slug ? 'bg-[#7ef7c7] text-[#07130f] border-[#7ef7c7] shadow-[0_0_20px_rgba(126,247,199,0.18)]' : 'bg-[#07130f] text-[#9abeb2] border-[#7ef7c7]/10 hover:border-[#7ef7c7]/30 hover:text-[#ebfff9]'}`}
 onClick={() => handleTabClick(g.slug)}
 >
 {g.name}
 </button>
 ))}
 </div>

 <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 md:gap-6">
 {movies.length === 0 && isFetching ? (
 Array.from({ length: 10 }).map((_, idx) => (
 <MovieCardSkeleton key={`skeleton-${idx}`} />
 ))
 ) : (
 movies.map((item, idx) => (
 <MovieCard 
 key={`${item.slug}-${idx}`} 
 item={item} 
 onClick={() => { setCurrentMovieSlug(item.slug); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
 />
 ))
 )}
 </div>

 {movies.length > 0 && isFetching && (
 <div className="text-center py-15 text-[var(--terminal-green)] font-black text-[1.1rem] font-mono tracking-widest uppercase">
 <Loader2 size={28} className="animate-spin inline-block mr-3 text-[var(--terminal-green)] align-middle" /> LOADING...
 </div>
 )}
 <div ref={observerTarget} className="h-2.5 w-full"></div>
 </section>
 );
};
