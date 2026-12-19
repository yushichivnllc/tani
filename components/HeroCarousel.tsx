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
      {/* Banner tối — khối "Book a ride" đặc trưng */}
      <div className="relative overflow-hidden rounded-[32px] bg-[#171716] border border-white/10 px-8 py-10 md:px-14 md:py-14 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
        {/* trang trí lime tối giản */}
        <div className="absolute right-[-60px] top-[-60px] w-[280px] h-[280px] rounded-full border-[3px] border-[#c6f432]/25"></div>
        <div className="absolute right-[72px] top-[64px] w-2.5 h-2.5 rounded-full bg-[#c6f432] shadow-[0_0_18px_rgba(198,244,50,0.8)]"></div>

        <div className="relative z-10 max-w-[62%] max-md:max-w-full">
          <span className="inline-flex items-center gap-1.5 border border-white/25 text-white/80 text-[0.72rem] font-medium px-3.5 py-1.5 rounded-full tracking-wide">
            Phim hay · mỗi ngày
          </span>
          <h1 className="text-white pixel-title text-[2.3rem] md:text-[3.6rem] leading-[1.03] mt-5">
            Phim mới nổi bật<br />tuần này
          </h1>
          <p className="text-white/55 text-[0.95rem] md:text-[1.12rem] font-normal mt-4 max-w-[440px] leading-relaxed">
            Cập nhật mỗi ngày — chọn một phim và bắt đầu ngay thôi nào!
          </p>

          {/* CTA lime + orb đen (kiểu "Book a ride") */}
          <button
            className="mt-8 inline-flex items-center gap-3 bg-[#c6f432] text-[#111211] font-bold text-[1.02rem] pl-7 pr-2 py-2 rounded-full shadow-[0_16px_36px_rgba(198,244,50,0.35)] hover:-translate-y-0.5 hover:brightness-105 transition-all cursor-pointer"
            onClick={() => scroll('right')}
          >
            Khám phá ngay
            <span className="w-11 h-11 rounded-full bg-[#111211] text-white flex items-center justify-center">
              <Arrow size={19} />
            </span>
          </button>
        </div>

        {/* card số liệu nổi (kiểu "Your Rewards 320 pts") */}
        <div className="absolute right-8 bottom-9 hidden lg:block">
          <div className="bg-[#222220] rounded-[20px] px-6 py-5 shadow-[0_18px_44px_rgba(0,0,0,0.4)] w-[220px]">
            <div className="flex items-center justify-between">
              <span className="text-white/55 text-[0.72rem] font-medium">Tuần này</span>
              <span className="bg-[#c6f432] text-[#111211] text-[0.66rem] font-bold px-2.5 py-1 rounded-full">Mới →</span>
            </div>
            <div className="text-[#c6f432] text-[2.35rem] font-extrabold leading-none mt-2.5 tracking-tight">{movies.length}+</div>
            <div className="text-white/45 text-[0.72rem] mt-1.5">phim đề cử dành cho bạn</div>
            <div className="mt-3 h-[5px] w-full bg-white/10 rounded-full overflow-hidden">
              <div className="h-full w-[72%] bg-[#c6f432] rounded-full"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Đầu mục + nút trượt */}
      <div className="flex items-end justify-between mt-10 mb-4 px-1">
        <div>
          <h2 className="pixel-title text-[1.55rem] md:text-[1.95rem] leading-none flex items-center gap-2.5"><span className="w-2.5 h-2.5 rounded-[4px] bg-[#c6f432] shadow-[0_0_12px_rgba(198,244,50,0.7)] inline-block"></span>Danh sách đề cử</h2>
          <p className="text-[0.9rem] text-[var(--terminal-ink-muted)] font-semibold mt-1.5">Kéo ngang để xem thêm nhiều phim hay</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => scroll('left')}
            className={`w-10 h-10 rounded-full bg-[var(--terminal-panel)] shadow-[0_10px_24px_rgba(0,0,0,0.14)] flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer ${canScrollLeft ? 'opacity-100' : 'opacity-35 pointer-events-none'}`}
          >
            <ChevronLeft className="w-5 h-5 text-[var(--terminal-ink)]" />
          </button>
          <button
            onClick={() => scroll('right')}
            className={`w-10 h-10 rounded-full bg-[var(--terminal-panel)] shadow-[0_10px_24px_rgba(0,0,0,0.14)] flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer ${canScrollRight ? 'opacity-100' : 'opacity-35 pointer-events-none'}`}
          >
            <ChevronRight className="w-5 h-5 text-[var(--terminal-ink)]" />
          </button>
        </div>
      </div>

      {/* Thẻ phim — nền pastel bo tròn */}
      <div
        ref={scrollRef}
        className="flex gap-5 md:gap-6 overflow-x-auto scrollbar-hide px-0.5 py-2 scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {movies.map((movie, i) => (
          <div
            key={movie.slug}
            className={`flex-shrink-0 w-[158px] md:w-[218px] group cursor-pointer rounded-[22px] p-2.5 border border-[var(--terminal-border)] transition-transform duration-300 hover:-translate-y-1.5 ${['tint-yellow', 'tint-pink', 'tint-lavender', 'tint-green', 'tint-sky', 'tint-orange'][i % 6]}`}
            onClick={() => {
              setCurrentMovieSlug(movie.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-[16px] shadow-[0_10px_24px_rgba(0,0,0,0.18)]">
              <img
                src={movie.poster_url || movie.thumb_url}
                alt={movie.name}
                onError={onImgError}
                className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                draggable={false}
                loading="lazy"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#111211]/80 via-transparent to-transparent" />

              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                <div className="w-13 h-13 md:w-14 md:h-14 bg-white rounded-full shadow-[0_14px_32px_rgba(0,0,0,0.35)] flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300">
                  <Play className="text-[#c6f432] ml-0.5 w-5 h-5 md:w-6 md:h-6" fill="currentColor" />
                </div>
              </div>

              {movie.tmdb?.vote_average ? (
                <span className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-[#171716] text-white text-[0.72rem] font-bold px-2.5 py-1 rounded-full shadow-[0_8px_20px_rgba(0,0,0,0.3)]">
                  <Star size={10} className="fill-[#c6f432] text-[#c6f432]" /> {Number(movie.tmdb.vote_average).toFixed(1)}
                </span>
              ) : null}

              <div className="absolute bottom-0 left-0 right-0 p-3">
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
    </section>
  );
};
