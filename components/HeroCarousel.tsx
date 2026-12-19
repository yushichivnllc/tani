'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, ChevronLeft, ChevronRight, Star, ChevronRight as Arrow, Sparkles } from 'lucide-react';
import { FlowerSticker, StarSticker, BeanMascot } from '@/components/Stickers';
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
      {/* Banner đậm — kiểu "hoạt động" của app nội dung */}
      <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#223020] via-[#2b3d24] to-[#33492a] px-8 py-9 md:px-12 md:py-12 shadow-[0_20px_50px_rgba(34,48,32,0.35)]">
        {/* tia nắng nền */}
        <div className="absolute inset-0 opacity-[0.14]" style={{ backgroundImage: 'repeating-conic-gradient(from 0deg at 82% 40%, #ffe884 0deg 8deg, transparent 8deg 24deg)' }}></div>

        {/* nội dung trái */}
        <div className="relative z-10 max-w-[62%] max-md:max-w-full">
          <span className="inline-flex items-center gap-1.5 bg-[#ffd84d] text-[#213520] text-[0.75rem] font-extrabold px-3.5 py-1.5 rounded-full shadow-[0_6px_16px_rgba(255,216,77,0.4)]">
            <Sparkles size={13} /> Tuần lễ phim hay
          </span>
          <h1 className="text-white pixel-title text-[2.15rem] md:text-[3.25rem] leading-[1.06] mt-4">
            Phim mới nổi bật<br />tuần này
          </h1>
          <p className="text-white/70 text-[0.95rem] md:text-[1.1rem] font-semibold mt-3 max-w-[440px]">
            Cập nhật mỗi ngày — chọn một phim và bắt đầu ngay thôi nào!
          </p>
          <button
            className="mt-6 inline-flex items-center gap-2 bg-[#e6ddff] text-[#213520] font-extrabold text-[0.95rem] px-6 py-3.5 rounded-full shadow-[0_12px_28px_rgba(179,157,255,0.45)] hover:-translate-y-0.5 hover:bg-white transition-all cursor-pointer"
            onClick={() => scroll('right')}
          >
            Khám phá ngay <Arrow size={17} />
          </button>
        </div>

        {/* mascot + sticker phải */}
        <div className="absolute right-6 bottom-0 hidden md:flex items-end gap-2">
          <FlowerSticker size={52} className="doodle-float absolute right-[132px] top-4 rotate-[-12deg]" />
          <StarSticker size={42} className="doodle-float absolute right-[72px] top-[-8px] rotate-12" />
          <BeanMascot size={128} className="drop-shadow-[0_14px_24px_rgba(0,0,0,0.35)]" />
        </div>
      </div>

      {/* Đầu mục + nút trượt */}
      <div className="flex items-end justify-between mt-10 mb-4 px-1">
        <div>
          <h2 className="pixel-title text-[1.55rem] md:text-[1.95rem] leading-none">Danh sách đề cử</h2>
          <p className="text-[0.9rem] text-[#6f8264] font-semibold mt-1.5">Kéo ngang để xem thêm nhiều phim hay</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => scroll('left')}
            className={`w-10 h-10 rounded-full bg-white shadow-[0_10px_24px_rgba(70,130,50,0.14)] flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer ${canScrollLeft ? 'opacity-100' : 'opacity-35 pointer-events-none'}`}
          >
            <ChevronLeft className="w-5 h-5 text-[#213520]" />
          </button>
          <button
            onClick={() => scroll('right')}
            className={`w-10 h-10 rounded-full bg-white shadow-[0_10px_24px_rgba(70,130,50,0.14)] flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer ${canScrollRight ? 'opacity-100' : 'opacity-35 pointer-events-none'}`}
          >
            <ChevronRight className="w-5 h-5 text-[#213520]" />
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
            className={`flex-shrink-0 w-[158px] md:w-[218px] group cursor-pointer rounded-[22px] p-2.5 transition-transform duration-300 hover:-translate-y-1.5 ${['tint-yellow', 'tint-pink', 'tint-lavender', 'tint-green', 'tint-sky', 'tint-orange'][i % 6]}`}
            onClick={() => {
              setCurrentMovieSlug(movie.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="relative aspect-[2/3] overflow-hidden rounded-[16px] shadow-[0_10px_24px_rgba(34,48,32,0.18)]">
              <img
                src={movie.poster_url || movie.thumb_url}
                alt={movie.name}
                onError={onImgError}
                className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                draggable={false}
                loading="lazy"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#213520]/80 via-transparent to-transparent" />

              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                <div className="w-13 h-13 md:w-14 md:h-14 bg-white rounded-full shadow-[0_14px_32px_rgba(34,48,32,0.35)] flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300">
                  <Play className="text-[#42c24e] ml-0.5 w-5 h-5 md:w-6 md:h-6" fill="currentColor" />
                </div>
              </div>

              {movie.tmdb?.vote_average ? (
                <span className="absolute top-2.5 right-2.5 flex items-center gap-1 sticker text-[0.72rem] font-extrabold px-2.5 py-1 text-[#213520]">
                  <Star size={10} className="fill-[#ffd84d] text-[#e8b93a]" /> {Number(movie.tmdb.vote_average).toFixed(1)}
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
