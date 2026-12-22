'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Loader2, Heart, Star, ChevronRight } from 'lucide-react';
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
  const tint = ['tint-yellow', 'tint-pink', 'tint-lavender', 'tint-green', 'tint-sky', 'tint-orange'][(item.slug || '').length % 6];

  return (
    <div 
      className={`explore-card flex flex-col relative group select-none rounded-[22px] overflow-hidden shadow-[0_12px_30px_rgba(0,0,0,0.12)] transition-transform duration-300 hover:-translate-y-1.5 cursor-pointer ${tint}`}
      onClick={onClick}
    >
      <div className="relative w-full aspect-[4/5] md:aspect-[3/4] overflow-hidden rounded-[16px] m-2.5 mb-0">

        {/* 1 chip duy nhất: điểm đánh giá */}
        {rating ? (
          <span className="movie-rating absolute top-3 right-3 z-[15] flex items-center gap-1 bg-[#171716] text-white text-[0.72rem] font-bold px-2.5 py-1 rounded-full shadow-[0_8px_20px_rgba(0,0,0,0.3)]">
            <Star size={10} className="fill-[var(--terminal-accent)] text-[var(--terminal-accent)]" /> {Number(rating).toFixed(1)}
          </span>
        ) : null}

        <div className="absolute inset-0 bg-[#111211]/25 z-[10] opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none"></div>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[20] opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100 pointer-events-none">
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-[0_14px_32px_rgba(0,0,0,0.3)]">
            <Play size={19} className="fill-[#111211] text-[var(--terminal-ink)] ml-0.5" />
          </div>
        </div>

        <button 
          className={`movie-favorite absolute bottom-3 right-3 z-[25] transition-all duration-300 w-9 h-9 rounded-full flex items-center justify-center bg-white/90 shadow-[0_8px_20px_rgba(0,0,0,0.18)] cursor-pointer opacity-0 group-hover:opacity-100 ${isLiked ? 'text-[#ff4d4f] opacity-100' : 'text-[var(--terminal-ink-muted)] hover:text-[#ff4d4f]'}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(item);
          }}
          title={isLiked ? "Bỏ Lưu" : "Lưu Phim"}
        >
          <Heart size={15} className={isLiked ? "fill-[#ff4d4f]" : ""} />
        </button>

        {!isImgLoaded && (
          <div className="absolute inset-0 shimmer z-[1]" />
        )}

        <img 
          src={item.poster_url || item.thumb_url} 
          alt={item.name} 
          loading="lazy"
          onLoad={() => setIsImgLoaded(true)}
          className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 relative z-[2] ${isImgLoaded ? 'opacity-100' : 'opacity-0'}`} 
          onError={(e) => { 
            onImgError(e);
            setIsImgLoaded(true);
          }} 
        />
      </div>

      <div className="w-full px-3.5 pt-2.5 pb-3.5 flex flex-col">
        <h3 className="text-[var(--terminal-ink)] font-extrabold text-[0.95rem] leading-snug line-clamp-1">{item.name}</h3>
        <div className="flex items-center gap-2 text-[0.78rem] font-semibold text-[var(--terminal-ink-muted)] mt-1 truncate">
          <span className="truncate">{item.episode_current || item.lang || item.origin_name || ''}</span>
          {item.year ? <span className="shrink-0 w-1 h-1 rounded-full bg-[var(--terminal-ink-faint)]"></span> : null}
          {item.year ? <span className="shrink-0">{item.year}</span> : null}
        </div>
      </div>
    </div>
  );
};

export const MovieCardSkeleton = () => {
  return (
    <div className="bg-[var(--terminal-panel)] border border-[var(--terminal-border)] rounded-[24px] flex flex-col relative w-full overflow-hidden shadow-[0_14px_34px_rgba(0,0,0,0.08)]">
      <div className="w-full aspect-[4/5] md:aspect-[3/4] shimmer" />
      <div className="px-4 py-3.5 flex flex-col gap-2">
        <div className="h-3.5 w-4/5 rounded-full shimmer" />
        <div className="h-3 w-2/5 rounded-full shimmer" />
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
    <section id="explore-section" className="w-full">
      {/* đầu mục thoáng */}
      <div className="flex items-end justify-between mb-4 px-1">
        <div>
          <h2 className="pixel-title text-[1.75rem] md:text-[2.25rem] leading-none flex items-center gap-3"><span className="w-3 h-3 rounded-[5px] bg-[var(--terminal-accent)] shadow-[0_0_14px_rgba(var(--terminal-accent-rgb),0.7)] inline-block"></span>Khám phá thể loại</h2>
          <p className="text-[0.92rem] text-[var(--terminal-ink-muted)] font-semibold mt-1.5">Chọn thể loại bạn thích và cuộn để xem thêm</p>
        </div>
        <button className="pixel-badge pixel-badge-dark text-[0.8rem] cursor-pointer shrink-0 ml-4">
          Xem tất cả <ChevronRight size={14} />
        </button>
      </div>

      <div aria-hidden="true" className="xp-address"><span>Địa chỉ</span><span>▣ &nbsp;Tani / Thư viện / {sortedGenres.find(g => g.slug === currentTabSlug)?.name || 'Tất cả'}</span></div>
      {/* pill thể loại — active đậm màu như filter của app mobile */}
      <div className="explore-tabs flex gap-6 overflow-x-auto pb-2 mb-8 scrollbar-none px-1">
        {sortedGenres.map(g => (
          <button 
            key={g.slug}
            aria-pressed={currentTabSlug === g.slug}
            className="explore-tab flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group/tab"
            onClick={() => handleTabClick(g.slug)}
          >
            <span className={`text-[0.95rem] whitespace-nowrap transition-colors ${currentTabSlug === g.slug ? 'text-[var(--terminal-ink)] font-extrabold' : 'text-[var(--terminal-ink-muted)] font-bold group-hover/tab:text-[var(--terminal-ink)]'}`}>
              {g.name}
            </span>
            <span className={`w-1.5 h-1.5 rounded-full transition-all ${currentTabSlug === g.slug ? 'bg-[var(--terminal-accent)]' : 'bg-transparent'}`}></span>
          </button>
        ))}
      </div>

      <div className="explore-grid grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-5 md:gap-6">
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
        <div className="text-center py-10 text-[var(--terminal-ink)] font-extrabold text-[0.95rem]">
          <Loader2 size={22} className="animate-spin inline-block mr-2.5 align-middle" /> Đang tải thêm...
        </div>
      )}
      <div ref={observerTarget} className="h-2.5 w-full"></div>
    </section>
  );
};
