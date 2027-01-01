'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, ArrowRight, Sparkles, Download } from 'lucide-react';
import { getApiItems, isApiSuccess, searchMovies, normalizeMovies, onImgError } from '@/lib/api';
import { useAppContext } from '@/lib/store';
import { AvatarMenu } from '@/components/AvatarMenu';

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
  const { setCurrentMovieSlug, recentSearches, addRecentSearch, clearRecentSearches } = useAppContext();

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
    <header className={`site-header-outer fixed top-0 right-0 w-[calc(100%-104px)] max-lg:w-full h-[60px] max-md:h-[54px] flex items-center px-5 lg:px-8 max-md:px-4 z-[500] transition-all duration-300 ${isScrolled ? 'bg-[var(--terminal-bg)]/85 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.10)]' : 'bg-transparent'}`}>

      {/* Thanh header bo tròn — nền xanh lá nhạt như app */}
      <div className="site-header-shell flex items-center gap-2 w-full bg-[var(--terminal-panel)]/85 backdrop-blur-xl border border-[var(--terminal-border)] rounded-full pl-3 pr-1 py-0 shadow-[0_12px_32px_rgba(0,0,0,0.12)] focus-within:ring-2 focus-within:ring-[var(--terminal-accent)]">

        {/* Search — pill trắng */}
        <div className="flex-1 min-w-0 flex" ref={searchRef}>
          <div className="relative w-full">
            <div className="site-header-search flex items-center gap-2 bg-transparent pr-0.5 py-0">

              <Search size={17} className="text-[var(--terminal-ink-faint)] shrink-0 max-md:w-4 max-md:h-4" />
              <input 
                type="text" 
                placeholder="Tìm phim, anime, chiếu rạp..." 
                className="flex-1 min-w-0 bg-transparent px-2 py-1 text-[var(--terminal-ink)] w-full outline-none text-[14.5px] font-semibold placeholder:text-[var(--terminal-ink-faint)]"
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
                className="site-search-submit w-9 h-9 shrink-0 rounded-full bg-[#111211] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-[0_8px_18px_rgba(0,0,0,0.25)]"
                title="Tìm kiếm"
              >
                <Search size={17} />
              </button>
            </div>
            
            {showDropdown && (
              <div className="absolute top-[calc(100%+12px)] left-0 w-full bg-[var(--terminal-panel)] border border-[var(--terminal-border)] shadow-[0_22px_56px_rgba(0,0,0,0.18)] max-h-[60vh] flex flex-col overflow-hidden z-[101] rounded-[22px]">
                <div className="overflow-y-auto p-3 flex-1">
                  {searchQuery.trim() ? (
                    isSearching ? (
                      <div className="p-10 text-center text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold">Đang tìm kiếm...</div>
                    ) : searchResults.length > 0 ? (
                      searchResults.slice(0, 5).map((item) => (
                        <div key={item._id} className="flex gap-3.5 p-3 rounded-[16px] cursor-pointer transition-all hover:bg-[var(--terminal-panel-2)]" onClick={() => handleSelectMovie(item.slug)}>
                          <div className="w-12 h-[68px] rounded-[12px] bg-[var(--terminal-panel-2)] overflow-hidden shrink-0">
                            <img src={item.thumb_url || item.poster_url} alt={item.name} className="w-full h-full object-cover" onError={onImgError} />
                          </div>
                          <div className="flex flex-col justify-center overflow-hidden">
                            <div className="text-[0.95rem] font-extrabold text-[var(--terminal-ink)] whitespace-nowrap overflow-hidden text-ellipsis">{item.name}</div>
                            <div className="text-[0.8rem] text-[var(--terminal-ink-muted)] mt-1 font-semibold whitespace-nowrap overflow-hidden text-ellipsis">{item.origin_name || item.year || ''}</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-10 text-center text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold">Không tìm thấy phim.</div>
                    )
                  ) : (
                    recentSearches.length > 0 ? (
                      <div className="flex flex-col">
                        <div className="flex justify-between items-center px-3 py-2">
                          <span className="text-[0.85rem] font-extrabold text-[var(--terminal-ink-muted)]">Tìm kiếm gần đây</span>
                          <button className="text-[0.8rem] text-[var(--terminal-ink-faint)] hover:text-[#ff4d4f] font-bold transition-colors" onClick={(e) => { e.stopPropagation(); clearRecentSearches(); }}>Xóa</button>
                        </div>
                        {recentSearches.map((query, idx) => (
                          <div key={idx} className="flex items-center gap-3 p-3 rounded-[14px] cursor-pointer transition-all hover:bg-[var(--terminal-panel-2)]" onClick={() => handleRecentSearchClick(query)}>
                            <Search size={16} className="text-[var(--terminal-ink-faint)]" />
                            <span className="text-[0.95rem] font-semibold text-[var(--terminal-ink)]">{query}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-10 text-center text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold">Nhập tên phim để tìm kiếm...</div>
                    )
                  )}
                </div>
                
                {!isSearching && searchQuery.trim() && (
                  <div className="p-3 border-t border-[rgba(0,0,0,0.14)] bg-[var(--terminal-panel-2)]">
                    <button 
                      className="pixel-button w-full py-3 px-4 text-[0.95rem] flex items-center justify-center gap-2" 
                      onClick={handleSeeAllResults}
                    >
                      Xem tất cả kết quả <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Actions — tải app và menu người dùng */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/download"
            aria-label="Tải ứng dụng Android T-ANIME"
            title="Tải app Android"
            className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] px-2 text-[var(--terminal-accent-contrast)] shadow-[0_8px_18px_rgba(var(--terminal-accent-rgb),0.22)] transition hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terminal-accent)] focus-visible:ring-offset-2 sm:px-3"
          >
            <Download size={17} aria-hidden="true" />
            <span className="hidden text-xs font-black sm:inline">Tải app</span>
          </Link>
          <AvatarMenu />
        </div>
      </div>
    </header>
  );
};
