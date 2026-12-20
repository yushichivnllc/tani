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
    <section className="w-full min-h-[500px]">
      {/* đầu mục sạch */}
      <div className="mb-7 px-1">
        <h2 className="pixel-title text-[1.75rem] md:text-[2.25rem] leading-none flex items-center gap-3">
          <span className="w-3 h-3 rounded-[5px] bg-[var(--terminal-accent)] shadow-[0_0_14px_rgba(var(--terminal-accent-rgb),0.7)] inline-block"></span>
          Kết quả tìm kiếm
        </h2>
        <p className="text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold mt-2">
          {query ? `Hiển thị kết quả cho "${query}"` : 'Vui lòng nhập từ khóa tìm kiếm'}
        </p>
      </div>

      {/* bộ lọc — pill trắng */}
      {movies.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-8 px-1">
          <div className="flex items-center bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-full pl-4 pr-3 py-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.10)] hover:-translate-y-0.5 transition-transform">
            <Filter size={16} className="text-[var(--terminal-accent)] mr-2" />
            <select 
              value={selectedGenre} 
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="bg-transparent border-none text-[0.88rem] font-bold text-[var(--terminal-ink)] outline-none cursor-pointer appearance-none pr-3"
            >
              <option value="">Tất cả thể loại</option>
              {availableGenres.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div className="flex items-center bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-full pl-4 pr-3 py-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.10)] hover:-translate-y-0.5 transition-transform">
            <Calendar size={16} className="text-[var(--terminal-accent)] mr-2" />
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-transparent border-none text-[0.88rem] font-bold text-[var(--terminal-ink)] outline-none cursor-pointer appearance-none pr-3"
            >
              <option value="">Tất cả năm</option>
              {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="flex items-center bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-full pl-4 pr-3 py-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.10)] hover:-translate-y-0.5 transition-transform">
            <Monitor size={16} className="text-[var(--terminal-accent)] mr-2" />
            <select 
              value={selectedQuality} 
              onChange={(e) => setSelectedQuality(e.target.value)}
              className="bg-transparent border-none text-[0.88rem] font-bold text-[var(--terminal-ink)] outline-none cursor-pointer appearance-none pr-3"
            >
              <option value="">Mọi chất lượng</option>
              {availableQualities.map(q => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>
        </div>
      )}

      {isInitialLoad && isFetching ? (
        <div className="flex flex-col items-center justify-center py-24">
          <div className="w-11 h-11 border-4 border-[var(--terminal-border)] border-t-[var(--terminal-accent)] rounded-full animate-spin mb-4"></div>
          <div className="text-[var(--terminal-ink-muted)] font-bold">Đang tìm kiếm...</div>
        </div>
      ) : movies.length > 0 ? (
        <>
          {filteredMovies.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5 md:gap-6">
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
            <div className="flex flex-col items-center justify-center py-16 text-center bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-[24px] shadow-[0_14px_34px_rgba(0,0,0,0.08)]">
              <Filter size={42} className="text-[var(--terminal-accent)] mb-4 opacity-50" />
              <h3 className="text-lg font-extrabold text-[var(--terminal-ink)] mb-2">Không có kết quả phù hợp bộ lọc</h3>
              <p className="text-[var(--terminal-ink-muted)] max-w-[400px] font-semibold">Thử thay đổi bộ lọc để xem thêm phim nhé.</p>
            </div>
          )}
          
          {hasMore && (
            <div ref={observerTarget} className="flex justify-center py-10">
              {isFetching && (
                <div className="flex items-center gap-3 text-[var(--terminal-accent)] font-bold">
                  <div className="w-5 h-5 border-4 border-[var(--terminal-border)] border-t-[var(--terminal-accent)] rounded-full animate-spin"></div>
                  Đang tải thêm...
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-[24px] shadow-[0_14px_34px_rgba(0,0,0,0.08)]">
          <div className="w-18 h-18 rounded-full bg-[var(--terminal-panel-2)] flex items-center justify-center text-[var(--terminal-accent)] mb-5">
            <Search size={32} />
          </div>
          <h3 className="text-xl font-extrabold text-[var(--terminal-ink)] mb-2">
            {query ? 'Không tìm thấy kết quả' : 'Bắt đầu tìm kiếm'}
          </h3>
          <p className="text-[var(--terminal-ink-muted)] font-semibold max-w-[420px]">
            {query ? (
              <>
                Rất tiếc, không có phim nào phù hợp với từ khóa &quot;{query}&quot;.<br />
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
