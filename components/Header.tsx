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
    <header className={`fixed top-0 right-0 w-[calc(100%-104px)] max-lg:w-full h-[80px] max-md:h-[70px] flex items-center justify-between px-6 lg:px-10 max-md:px-5 z-[500] transition-all duration-300 ${isScrolled ? 'bg-white/80 backdrop-blur-xl shadow-[0_12px_36px_rgba(43,108,230,0.10)]' : 'bg-transparent'}`}>

      {/* Logo — khối bo tròn đậm + wordmark */}
      <div className="flex-1 basis-0 flex items-center justify-start">
        <div className="flex items-center gap-2.5 cursor-pointer group" onClick={() => router.push('/')}>
          <div className="w-9 h-9 rounded-[12px] bg-[#17181c] text-white flex items-center justify-center font-black text-lg shadow-[0_10px_24px_rgba(23,24,28,0.22)] group-hover:-translate-y-0.5 transition-transform">t</div>
          <span className="font-mono font-extrabold text-[1.25rem] text-[var(--terminal-ink)] tracking-tight max-md:hidden">T-ANIME</span>
        </div>
      </div>

      {/* Search — pill trắng bo tròn + nút tròn xanh */}
      <div className="flex-[2] max-md:flex-[3] basis-0 flex justify-center max-md:px-2" ref={searchRef}>
        <div className="relative w-full max-w-[520px]">
          <div className="flex items-center gap-2 bg-white rounded-full pl-5 pr-1.5 py-1.5 shadow-[0_14px_36px_rgba(43,108,230,0.12)] transition-all focus-within:shadow-[0_18px_44px_rgba(59,123,240,0.22)]">

            <Search size={18} className="text-[var(--terminal-ink-faint)] shrink-0 max-md:w-4 max-md:h-4" />
            <input 
              type="text" 
              placeholder="Tìm phim, anime, chiếu rạp..." 
              className="flex-1 min-w-0 bg-transparent px-2 py-2 text-[var(--terminal-ink)] w-full outline-none text-[15px] font-semibold placeholder:text-[var(--terminal-ink-faint)]"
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
              className="w-10 h-10 shrink-0 rounded-full bg-[#3b7bf0] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-[0_8px_18px_rgba(59,123,240,0.4)]"
              title="Tìm kiếm"
            >
              <Search size={18} />
            </button>
          </div>
          
          {showDropdown && (
            <div className="absolute top-[calc(100%+12px)] left-0 w-full bg-white shadow-[0_24px_60px_rgba(43,108,230,0.16)] max-h-[60vh] flex flex-col overflow-hidden z-[101] rounded-[22px]">
              <div className="overflow-y-auto p-3 flex-1">
                {searchQuery.trim() ? (
                  isSearching ? (
                    <div className="p-10 text-center text-[0.95rem] text-[var(--terminal-ink-muted)] font-semibold">Đang tìm kiếm...</div>
                  ) : searchResults.length > 0 ? (
                    searchResults.slice(0, 5).map((item) => (
                      <div key={item._id} className="flex gap-3.5 p-3 rounded-[16px] cursor-pointer transition-all hover:bg-[#e9f1fe]" onClick={() => handleSelectMovie(item.slug)}>
                        <div className="w-12 h-[68px] rounded-[12px] bg-[#eef3fb] overflow-hidden shrink-0">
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
                        <button className="text-[0.8rem] text-[var(--terminal-ink-faint)] hover:text-[#ff6b85] font-bold transition-colors" onClick={(e) => { e.stopPropagation(); clearRecentSearches(); }}>Xóa</button>
                      </div>
                      {recentSearches.map((query, idx) => (
                        <div key={idx} className="flex items-center gap-3 p-3 rounded-[14px] cursor-pointer transition-all hover:bg-[#e9f1fe]" onClick={() => handleRecentSearchClick(query)}>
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
                <div className="p-3 border-t border-[var(--terminal-border)] bg-[#f4f8fe]">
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

      {/* Actions — nút tròn trắng */}
      <div className="flex-1 basis-0 flex items-center justify-end gap-2.5 sm:gap-3">
        <button className="w-10 h-10 max-md:w-9 max-md:h-9 rounded-full bg-white shadow-[0_10px_26px_rgba(43,108,230,0.12)] text-[var(--terminal-ink-muted)] flex items-center justify-center transition-all hover:-translate-y-0.5 hover:text-[#3b7bf0]" onClick={toggleTheme} title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ đêm'}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button className="w-10 h-10 max-md:w-9 max-md:h-9 rounded-full bg-white shadow-[0_10px_26px_rgba(43,108,230,0.12)] text-[var(--terminal-ink-muted)] flex items-center justify-center transition-all hover:-translate-y-0.5 hover:text-[#3b7bf0]" onClick={() => setIsScanModalOpen(true)} title="Công Cụ Quét Dữ Liệu">
          <Database size={17} />
        </button>
        <button className="w-10 h-10 max-md:w-9 max-md:h-9 rounded-full bg-white shadow-[0_10px_26px_rgba(43,108,230,0.12)] text-[var(--terminal-ink-muted)] flex items-center justify-center transition-all relative hover:-translate-y-0.5 hover:text-[#3b7bf0]" onClick={() => setIsNotificationModalOpen(true)}>
          <Bell size={17} />
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#ff6b85] rounded-full border-2 border-white"></span>
        </button>
      </div>
    </header>
  );
};
