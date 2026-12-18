'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ChevronLeft, ChevronRight, Star, ChevronRight as Arrow } from 'lucide-react';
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
    <section className="relative w-full flex flex-col">
      {/* Đầu mục thoáng: tiêu đề lớn + phụ đề nhẹ + nút xem tất cả */}
      <div className="flex items-end justify-between mb-5 px-1">
        <div>
          <h1 className="pixel-title text-[2.1rem] md:text-[3rem] leading-[1.05]">
            Phim mới<br className="hidden md:block" /> nổi bật tuần này
          </h1>
          <p className="text-[0.95rem] md:text-[1.05rem] text-[var(--terminal-ink-muted)] font-semibold mt-2">
            Cập nhật mỗi ngày — chọn một phim và bắt đầu ngay
          </p>
        </div>
        <button className="pixel-badge pixel-badge-dark text-[0.8rem] cursor-pointer shrink-0 ml-4">
          Xem tất cả <Arrow size={14} />
        </button>
      </div>

      {/* Dải phim trượt ngang */}
      <div className="relative w-full group/carousel">
        {/* Nút mũi tên */}
        <button
          onClick={() => scroll('left')}
          className={`absolute left-0 md:left-2 top-[38%] -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center shadow-[0_12px_30px_rgba(43,108,230,0.18)] transition-all duration-300 hover:-translate-y-1 cursor-pointer ${canScrollLeft ? 'opacity-0 group-hover/carousel:opacity-100' : 'opacity-0 pointer-events-none'}`}
        >
          <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 text-[var(--terminal-ink)]" />
        </button>

        <button
          onClick={() => scroll('right')}
          className={`absolute right-0 md:right-2 top-[38%] -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 bg-white rounded-full flex items-center justify-center shadow-[0_12px_30px_rgba(43,108,230,0.18)] transition-all duration-300 hover:-translate-y-1 cursor-pointer ${canScrollRight ? 'opacity-0 group-hover/carousel:opacity-100' : 'opacity-0 pointer-events-none'}`}
        >
          <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-[var(--terminal-ink)]" />
        </button>

        {/* Thẻ phim */}
        <div
          ref={scrollRef}
          className="flex gap-5 md:gap-6 overflow-x-auto scrollbar-hide px-0.5 py-2 scroll-smooth"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {movies.map((movie) => (
            <div
              key={movie.slug}
              className="movie-card flex-shrink-0 w-[152px] md:w-[210px] group cursor-pointer"
              onClick={() => {
                setCurrentMovieSlug(movie.slug);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-[22px]">
                <img
                  src={movie.poster_url || movie.thumb_url}
                  alt={movie.name}
                  onError={onImgError}
                  className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  draggable={false}
                  loading="lazy"
                />

                {/* scrim nhẹ cho dễ đọc chữ */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#17253f]/85 via-[#17253f]/10 to-transparent" />

                {/* nút play tròn khi hover */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                  <div className="w-13 h-13 md:w-14 md:h-14 bg-white rounded-full shadow-[0_14px_32px_rgba(23,24,28,0.32)] flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300">
                    <Play className="text-[#3b7bf0] ml-0.5 w-5 h-5 md:w-6 md:h-6" fill="currentColor" />
                  </div>
                </div>

                {/* chip điểm — 1 chip duy nhất (gọn) */}
                {movie.tmdb?.vote_average ? (
                  <span className="absolute top-3 right-3 flex items-center gap-1 sticker text-[0.72rem] font-extrabold px-2.5 py-1 text-[var(--terminal-ink)]">
                    <Star size={10} className="fill-[#ffc95e] text-[#ffc95e]" /> {Number(movie.tmdb.vote_average).toFixed(1)}
                  </span>
                ) : null}

                {/* tên phim dưới ảnh */}
                <div className="absolute bottom-0 left-0 right-0 p-3.5">
                  <h3 className="text-white font-extrabold text-[0.92rem] md:text-[1.02rem] leading-snug line-clamp-2">
                    {movie.name}
                  </h3>
                  <div className="text-white/75 font-semibold text-[0.72rem] md:text-[0.78rem] mt-1 truncate">
                    {movie.episode_current || movie.lang || movie.year || ''}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
