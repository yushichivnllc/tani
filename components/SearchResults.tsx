'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Filter, Calendar, Monitor } from 'lucide-react';
import { getApiItems, isApiSuccess, searchMovies, normalizeMovies, getPagination } from '@/lib/api';
import { useAppContext } from '@/lib/store';
import { MovieCard } from '@/components/ExploreSection';

export const SearchResults = ({ query }: { query: string }) => {
 const router = useRouter();
 const { setCurrentMovieSlug } = useAppContext();
 const [movies, setMovies] = useState<any[]>([]);
 const [isFetching, setIsFetching] = useState(false);
 const [page, setPage] = useState(1);
 const [hasMore, setHasMore] = useState(true);
 const [isInitialLoad, setIsInitialLoad] = useState(true);
 const observerTarget = useRef<HTMLDivElement>(null);

 const [selectedGenre, setSelectedGenre] = useState('');
 const [selectedYear, setSelectedYear] = useState('');
 const [selectedQuality, setSelectedQuality] = useState('');

 // Reset state when query changes
 useEffect(() => {
 setMovies([]);
 setPage(1);
 setHasMore(true);
 setIsInitialLoad(true);
 setSelectedGenre('');
 setSelectedYear('');
 setSelectedQuality('');
 }, [query]);

 const { availableGenres, availableYears, availableQualities, filteredMovies } = useMemo(() => {
 const genresSet = new Set<string>();
 const yearsSet = new Set<string>();
 const qualitiesSet = new Set<string>();

 movies.forEach(m => {
 // Bóc tách category/the-loai
 if (m.category && Array.isArray(m.category)) {
 m.category.forEach((c: any) => genresSet.add(c.name));
 } else if (m.type_name) {
 genresSet.add(m.type_name);
 }
 
 if (m.year) yearsSet.add(m.year.toString());
 if (m.quality) qualitiesSet.add(m.quality);
 });

 const filtered = movies.filter(m => {
 const matchGenre = selectedGenre ? (m.category?.some((c: any) => c.name === selectedGenre) || m.type_name === selectedGenre) : true;
 const matchYear = selectedYear ? m.year?.toString() === selectedYear : true;
 const matchQuality = selectedQuality ? m.quality === selectedQuality : true;
 return matchGenre && matchYear && matchQuality;
 });

 return {
 availableGenres: Array.from(genresSet).sort(),
 availableYears: Array.from(yearsSet).sort().reverse(),
 availableQualities: Array.from(qualitiesSet).sort(),
 filteredMovies: filtered
 };
 }, [movies, selectedGenre, selectedYear, selectedQuality]);

 const fetchResults = useCallback(async (pageNum: number, isNewQuery: boolean) => {
 if (!query) return;
 
 setIsFetching(true);
 try {
 const data = await searchMovies(query, pageNum);
 const items = getApiItems(data);
 if (isApiSuccess(data) && items.length > 0) {
 setMovies(prev => isNewQuery ? normalizeMovies(items) : [...prev, ...normalizeMovies(items)]);
 
 const pagination = getPagination(data);
 if (pagination && pagination.totalPages !== undefined) {
 setHasMore(pagination.currentPage < pagination.totalPages);
 } else {
 setHasMore(items.length >= 24);
 }
 } else {
 if (isNewQuery) setMovies([]);
 setHasMore(false);
 }
 } catch (error) {
 console.error(error);
 if (isNewQuery) setMovies([]);
 setHasMore(false);
 } finally {
 setIsFetching(false);
 setIsInitialLoad(false);
 }
 }, [query]);

 // Fetch initial page
 useEffect(() => {
 if (query && isInitialLoad) {
 fetchResults(1, true);
 } else if (!query) {
 setMovies([]);
 setIsFetching(false);
 setHasMore(false);
 setIsInitialLoad(false);
 }
 }, [query, isInitialLoad, fetchResults]);

 // Intersection Observer for infinite scrolling
 useEffect(() => {
 const observer = new IntersectionObserver(
 entries => {
 if (entries[0].isIntersecting && hasMore && !isFetching && !isInitialLoad) {
 setPage(prev => {
 const nextPage = prev + 1;
 fetchResults(nextPage, false);
 return nextPage;
 });
 }
 },
 { rootMargin: '0px 0px 800px 0px' }
 );

 const currentTarget = observerTarget.current;
 if (currentTarget) {
 observer.observe(currentTarget);
 }

 return () => {
 if (currentTarget) {
 observer.unobserve(currentTarget);
 }
 };
 }, [hasMore, isFetching, isInitialLoad, fetchResults]);

 return (
 <section className="mt-4 rounded-[28px] border border-[#7ef7c7]/12 bg-[linear-gradient(180deg,rgba(8,17,15,0.96),rgba(11,20,18,0.9))] p-10 shadow-[0_18px_42px_rgba(0,0,0,0.22)] max-md:p-6 max-md:mx-4 min-h-[500px]">
 <div className="flex items-center gap-4 mb-8 max-md:mb-6">
 <div className="w-12 h-12 rounded-full border border-[#7ef7c7]/25 bg-[#07130f] flex items-center justify-center text-[#7ef7c7] shadow-[0_0_20px_rgba(126,247,199,0.12)]">
 <Search size={24} />
 </div>
 <div>
 <h2 className="text-[1.8rem] max-md:text-[1.4rem] font-black text-[#ebfff9] font-mono tracking-widest uppercase">
 [ KẾT QUẢ TÌM KIẾM ]
 </h2>
 <p className="text-[0.95rem] text-[#9abeb2] font-bold mt-1 font-mono uppercase">
 {query ? `Hiển thị kết quả cho "${query}"` : 'Vui lòng nhập từ khóa tìm kiếm'}
 </p>
 </div>
 </div>

 {/* Filter UI */}
 {movies.length > 0 && (
 <div className="flex flex-wrap items-center gap-4 mb-8">
 <div className="relative flex items-center bg-[#07130f] border border-[#7ef7c7]/15 rounded-[14px] px-5 py-3 hover:border-[#7ef7c7]/35 hover:-translate-y-1 transition-all">
 <Filter size={18} className="text-[#7ef7c7] mr-2.5" />
 <select 
 value={selectedGenre} 
 onChange={(e) => setSelectedGenre(e.target.value)}
 className="bg-transparent border-none text-[0.95rem] font-bold text-[#ebfff9] font-mono uppercase outline-none cursor-pointer appearance-none pr-4"
 >
 <option value="" className="text-[#ebfff9] bg-[#07130f]">[ Tất cả thể loại ]</option>
 {availableGenres.map(g => <option key={g} value={g} className="text-[#ebfff9] bg-[#07130f]">{g}</option>)}
 </select>
 </div>

 <div className="relative flex items-center bg-[#07130f] border border-[#7ef7c7]/15 rounded-[14px] px-5 py-3 hover:border-[#7ef7c7]/35 hover:-translate-y-1 transition-all">
 <Calendar size={18} className="text-[#7ef7c7] mr-2.5" />
 <select 
 value={selectedYear} 
 onChange={(e) => setSelectedYear(e.target.value)}
 className="bg-transparent border-none text-[0.95rem] font-bold text-[#ebfff9] font-mono uppercase outline-none cursor-pointer appearance-none pr-4"
 >
 <option value="" className="text-[#ebfff9] bg-[#07130f]">[ Tất cả năm ]</option>
 {availableYears.map(y => <option key={y} value={y} className="text-[#ebfff9] bg-[#07130f]">{y}</option>)}
 </select>
 </div>

 <div className="relative flex items-center bg-[#07130f] border border-[#7ef7c7]/15 rounded-[14px] px-5 py-3 hover:border-[#7ef7c7]/35 hover:-translate-y-1 transition-all">
 <Monitor size={18} className="text-[#7ef7c7] mr-2.5" />
 <select 
 value={selectedQuality} 
 onChange={(e) => setSelectedQuality(e.target.value)}
 className="bg-transparent border-none text-[0.95rem] font-bold text-[#ebfff9] font-mono uppercase outline-none cursor-pointer appearance-none pr-4"
 >
 <option value="" className="text-[#ebfff9] bg-[#07130f]">[ Mọi chất lượng ]</option>
 {availableQualities.map(q => <option key={q} value={q} className="text-[#ebfff9] bg-[#07130f]">{q}</option>)}
 </select>
 </div>
 </div>
 )}

 {isInitialLoad && isFetching ? (
 <div className="flex flex-col items-center justify-center py-20 border border-[var(--terminal-border)] rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.18)] bg-[var(--terminal-bg-2)]/40">
 <div className="w-12 h-12 border-4 border-[var(--terminal-border)] border-t-[var(--terminal-green)] rounded-full animate-spin mb-4"></div>
 <div className="text-[var(--terminal-green)] font-bold font-mono uppercase tracking-widest">[ ĐANG TÌM KIẾM DỮ LIỆU... ]</div>
 </div>
 ) : movies.length > 0 ? (
 <>
 {filteredMovies.length > 0 ? (
 <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 max-md:gap-4">
 {filteredMovies.map((item, idx) => (
 <MovieCard 
 key={`${item.slug}-${idx}`} 
 item={item} 
 onClick={() => { 
 setCurrentMovieSlug(item.slug); 
 router.push('/');
 }} 
 />
 ))}
 </div>
 ) : (
 <div className="flex flex-col items-center justify-center py-16 text-center bg-[var(--terminal-panel)] border border-dashed border-[var(--terminal-border-strong)] rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
 <Filter size={48} className="text-[var(--terminal-green)] mb-4 opacity-50" />
 <h3 className="text-lg font-black font-mono uppercase tracking-widest text-[var(--terminal-ink)] mb-2">[ KHÔNG CÓ KẾT QUẢ LỌC ]</h3>
 <p className="text-[var(--terminal-muted)] max-w-[400px] font-mono font-bold">Không tìm thấy phim nào thỏa mãn bộ lọc hiện tại trong số các kết quả đã tải.</p>
 </div>
 )}
 
 {hasMore && (
 <div ref={observerTarget} className="flex justify-center py-10">
 {isFetching && (
 <div className="flex items-center gap-3 text-[var(--terminal-green)] font-bold font-mono tracking-widest uppercase">
 <div className="w-6 h-6 border-4 border-[var(--terminal-border)] border-t-[var(--terminal-green)] rounded-full animate-spin"></div>
 [ ĐANG TẢI THÊM KẾT QUẢ... ]
 </div>
 )}
 </div>
 )}
 </>
 ) : (
 <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-[var(--terminal-border-strong)] rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.18)] bg-[var(--terminal-bg-2)]/40">
 <div className="w-20 h-20 rounded-[16px] border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] shadow-[0_10px_30px_rgba(0,0,0,0.18)] flex items-center justify-center text-[var(--terminal-green)] mb-6">
 <Search size={32} />
 </div>
 <h3 className="text-xl font-black font-mono tracking-widest uppercase text-[var(--terminal-ink)] mb-2">
 {query ? '[ KHÔNG TÌM THẤY KẾT QUẢ ]' : '[ BẮT ĐẦU TÌM KIẾM ]'}
 </h3>
 <p className="text-[var(--terminal-muted)] font-mono font-bold">
 {query ? (
 <>
 Rất tiếc, chúng tôi không tìm thấy phim nào phù hợp với từ khóa &quot;{query}&quot;.<br />
 Vui lòng thử lại với từ khóa khác.
 </>
 ) : (
 'Nhập tên phim bạn muốn tìm vào thanh tìm kiếm phía trên.'
 )}
 </p>
 </div>
 )}
 </section>
 );
};
