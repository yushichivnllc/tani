'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Database, Bell, ArrowRight, Moon, Sun } from 'lucide-react';
import { getApiItems, isApiSuccess, searchMovies, normalizeMovies, onImgError } from '@/lib/api';
import { useAppContext } from '@/lib/store';

export const Header = () => {
 const router = useRouter();
 const searchParams = useSearchParams();
 const queryParam = searchParams.get('q') || '';
 
 const [isScrolled, setIsScrolled] = useState(false);
 const [searchQuery, setSearchQuery] = useState(queryParam);
 const [searchResults, setSearchResults] = useState<any[]>([]);
 const [isSearching, setIsSearching] = useState(false);
 const [showDropdown, setShowDropdown] = useState(false);
 const searchRef = useRef<HTMLDivElement>(null);
 const { theme, toggleTheme, setCurrentMovieSlug, setIsScanModalOpen, setIsNotificationModalOpen, recentSearches, addRecentSearch, clearRecentSearches } = useAppContext();

 useEffect(() => {
 setSearchQuery(queryParam);
 }, [queryParam]);

 useEffect(() => {
 const handleScroll = () => {
 setIsScrolled(window.scrollY > 50);
 };
 window.addEventListener('scroll', handleScroll);
 return () => window.removeEventListener('scroll', handleScroll);
 }, []);

 useEffect(() => {
 const handleClickOutside = (event: MouseEvent) => {
 if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
 setShowDropdown(false);
 }
 };
 document.addEventListener('mousedown', handleClickOutside);
 return () => document.removeEventListener('mousedown', handleClickOutside);
 }, []);

 useEffect(() => {
 const delayDebounceFn = setTimeout(async () => {
 if (searchQuery.trim()) {
 setIsSearching(true);
 try {
 const data = await searchMovies(searchQuery);
 if (isApiSuccess(data)) {
 setSearchResults(normalizeMovies(getApiItems(data)));
 } else {
 setSearchResults([]);
 }
 } catch (error) {
 console.error(error);
 setSearchResults([]);
 } finally {
 setIsSearching(false);
 }
 } else {
 setSearchResults([]);
 }
 }, 500);

 return () => clearTimeout(delayDebounceFn);
 }, [searchQuery]);

 const handleSelectMovie = (slug: string) => {
 if (searchQuery.trim()) {
 addRecentSearch(searchQuery.trim());
 }
 setCurrentMovieSlug(slug);
 setShowDropdown(false);
 setSearchQuery('');
 if (window.location.pathname !== '/') {
 router.push('/');
 } else {
 window.scrollTo({ top: 0, behavior: 'smooth' });
 }
 };

 const handleSeeAllResults = () => {
 if (searchQuery.trim()) {
 addRecentSearch(searchQuery.trim());
 setShowDropdown(false);
 router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
 }
 };

 const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
 if (e.key === 'Enter') {
 handleSeeAllResults();
 }
 };

 const handleRecentSearchClick = (query: string) => {
 setSearchQuery(query);
 setShowDropdown(true);
 router.push(`/search?q=${encodeURIComponent(query)}`);
 };

 return (
 <header className={`fixed top-0 right-0 w-[calc(100%-100px)] max-lg:w-full h-[80px] max-md:h-[70px] flex items-center justify-between px-8 lg:px-10 max-md:px-5 z-[500] transition-all duration-300 ${isScrolled ? 'bg-white/85 border-b border-[#2eb35f]/15 backdrop-blur-xl shadow-[0_12px_32px_rgba(18,89,72,0.10)]' : 'bg-transparent'}`}>
 
 {/* Left: Logo */}
 <div className="flex-1 basis-0 flex items-center justify-start">
 <div className="flex items-center gap-3 cursor-pointer group" onClick={() => router.push('/')}>
 <div className="flex items-center gap-2">
 <span className="text-[#2eb35f] font-mono text-2xl font-bold tracking-tighter">[</span>
 <span className="text-[#123b32] font-black text-xl tracking-[0.15em] mt-0.5">T-ANIME</span>
 <span className="text-[#2eb35f] font-mono text-2xl font-bold tracking-tighter">]</span>
 </div>
 </div>
 </div>

 {/* Center: Search — thanh tìm kiếm bo tròn kiểu poster */}
 <div className="flex-[2] max-md:flex-[3] basis-0 flex justify-center max-md:px-2" ref={searchRef}>
 <div className="relative w-full max-w-[520px]">
 <div className="flex items-center gap-2 bg-[#123b32] border-2 border-white shadow-[0_12px_28px_rgba(18,89,72,0.20)] py-1.5 pl-4 pr-1.5 max-md:pl-3 transition-all rounded-full focus-within:shadow-[0_16px_34px_rgba(46,179,95,0.30)]">

 <Search size={18} className="text-[#8ce9b4] shrink-0 max-md:w-4 max-md:h-4" />
 <input 
 type="text" 
 placeholder="Tìm phim, anime, chiếu rạp..." 
 className="flex-1 min-w-0 bg-white rounded-full px-4 py-2 text-[#123b32] w-full outline-none text-[15px] font-semibold placeholder:text-[#5c8a7c]/80"
 value={searchQuery}
 onChange={(e) => {
 setSearchQuery(e.target.value);
 if (e.target.value.trim()) setShowDropdown(true);
 }}
 onFocus={() => searchQuery.trim() && setShowDropdown(true)}
 onKeyDown={handleKeyDown}
 />
 <button
 onClick={handleSeeAllResults}
 className="w-10 h-10 shrink-0 rounded-full bg-[#2eb35f] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-[0_6px_14px_rgba(46,179,95,0.4)]"
 title="Tìm kiếm"
 >
 <Search size={18} />
 </button>
 </div>
 
 {showDropdown && (
 <div className="absolute top-[calc(100%+12px)] left-0 w-full bg-white border-2 border-white shadow-[0_20px_48px_rgba(18,89,72,0.18)] max-h-[60vh] flex flex-col overflow-hidden z-[101] rounded-[22px]">
 <div className="overflow-y-auto p-3 flex-1">
 {searchQuery.trim() ? (
 isSearching ? (
 <div className="p-10 text-center text-[0.95rem] text-[#5c8a7c] font-semibold">Đang dò tìm tín hiệu...</div>
 ) : searchResults.length > 0 ? (
 searchResults.slice(0, 5).map((item) => (
 <div key={item._id} className="flex gap-4 p-3 rounded-[14px] border-b border-[#2eb35f]/10 cursor-pointer transition-all hover:bg-[#eafaf1]" onClick={() => handleSelectMovie(item.slug)}>
 <div className="w-14 h-20 rounded-[12px] bg-[#f2fbf7] border border-[#2eb35f]/20 overflow-hidden shrink-0">
 <img src={item.thumb_url || item.poster_url} alt={item.name} className="w-full h-full object-cover" onError={onImgError} />
 </div>
 <div className="flex flex-col justify-center overflow-hidden">
 <div className="text-base font-bold text-[#123b32] whitespace-nowrap overflow-hidden text-ellipsis">{item.name}</div>
 <div className="text-[0.8rem] text-[#5c8a7c] mt-1.5 font-mono whitespace-nowrap overflow-hidden text-ellipsis">{item.origin_name || item.year || ''}</div>
 </div>
 </div>
 ))
 ) : (
 <div className="p-10 text-center text-[0.95rem] text-[#5c8a7c] font-semibold">Không tìm thấy phim.</div>
 )
 ) : (
 recentSearches.length > 0 ? (
 <div className="flex flex-col">
 <div className="flex justify-between items-center px-3 py-2 border-b border-[#2eb35f]/10">
 <span className="text-[0.85rem] font-bold text-[#1e9e5b] uppercase tracking-wider font-mono">[ HISTORY ]</span>
 <button className="text-[0.8rem] text-[#5c8a7c] hover:underline font-mono" onClick={(e) => { e.stopPropagation(); clearRecentSearches(); }}>CLEAR</button>
 </div>
 {recentSearches.map((query, idx) => (
 <div key={idx} className="flex items-center gap-3 p-3 border-b border-[#2eb35f]/10 cursor-pointer transition-all hover:bg-[#eafaf1]" onClick={() => handleRecentSearchClick(query)}>
 <Search size={16} className="text-[#1e9e5b]" />
 <span className="text-[0.95rem] font-medium text-[#123b32] font-mono">{query}</span>
 </div>
 ))}
 </div>
 ) : (
 <div className="p-10 text-center text-[0.95rem] text-[#5c8a7c] font-semibold">Nhập tên phim để tìm kiếm...</div>
 )
 )}
 </div>
 
 {!isSearching && searchQuery.trim() && (
 <div className="p-3 border-t border-[#2eb35f]/10 bg-[#f2fbf7]">
 <button 
 className="w-full py-3 rounded-[14px] border border-[#2eb35f]/30 bg-[#2eb35f] text-white font-bold text-[0.95rem] flex items-center justify-center gap-2 transition-all hover:brightness-110 font-mono" 
 onClick={handleSeeAllResults}
 >
 [ VIEW ALL ] <ArrowRight size={16} />
 </button>
 </div>
 )}
 </div>
 )}
 </div>
 </div>

 {/* Right: Actions */}
 <div className="flex-1 basis-0 flex items-center justify-end gap-2 sm:gap-4">

 <button className="w-10 h-10 max-md:w-9 max-md:h-9 rounded-[12px] border border-[#2eb35f]/25 bg-white text-[#1e9e5b] flex items-center justify-center transition-all hover:border-[#2eb35f]/60 hover:shadow-[0_0_24px_rgba(46,179,95,0.18)]" onClick={() => setIsScanModalOpen(true)} title="Công Cụ Quét Dữ Liệu">
 <Database size={18} />
 </button>
 <button className="w-10 h-10 max-md:w-9 max-md:h-9 rounded-[12px] border border-[#2eb35f]/25 bg-white text-[#1e9e5b] flex items-center justify-center transition-all relative hover:border-[#2eb35f]/60 hover:shadow-[0_0_24px_rgba(46,179,95,0.18)]" onClick={() => setIsNotificationModalOpen(true)}>
 <Bell size={18} />
 <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#e879b8] rounded-full border border-white"></span>
 </button>
 </div>
 </header>
 );
};
