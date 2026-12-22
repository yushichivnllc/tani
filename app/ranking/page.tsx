'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Clapperboard, ExternalLink, Info, LoaderCircle, Play, RefreshCw, Search, Star, X } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { SidePanel } from '@/components/SidePanel';
import { ScanModal } from '@/components/ScanModal';
import { NotificationModal } from '@/components/NotificationModal';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';
import { useAppContext } from '@/lib/store';
import { readJsonResponse } from '@/lib/http';
import { findAnimeCover, normalizeAnimeTitle } from '@/lib/anime-cover';
import { FALLBACK_POSTER, fetchMovieDetails, getApiItems, isApiSuccess, normalizeMovies, searchMovies, type Movie } from '@/lib/api';

type Entry = { number: number; title: string; url: string; mal: string | null; al: string | null; kitsu: string | null; image: string | null };
type Match = { status: 'waiting' | 'checking' | 'missing' | 'error' } | { status: 'found'; movie: Movie };

// Compare the whole title, not a substring: a different season or remake must not
// silently link to the wrong film. Missing aliases may be searched manually.
const normalize = normalizeAnimeTitle;

function RankingCard({ entry }: { entry: Entry }) {
  const [match, setMatch] = useState<Match>({ status: 'waiting' });
  const [attempt, setAttempt] = useState(0);
  const [cover, setCover] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const { setCurrentMovieSlug } = useAppContext();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let started = false;
    const check = async () => {
      if (started) return;
      started = true;
      setMatch({ status: 'checking' });
      try {
        const result = await searchMovies(entry.title, 1, 24);
        if (!isApiSuccess(result)) throw new Error('Search unavailable');
        const target = normalize(entry.title);
        const candidates = normalizeMovies(getApiItems(result)).filter(movie => movie.slug && [movie.name, movie.origin_name || '', ...(movie.origin_name || '').split(/[,/]/)].some(name => normalize(name) === target));
        let found: Movie | undefined;
        for (const movie of candidates) {
          const details = await fetchMovieDetails(movie.slug);
          if (details.episodes.some(server => server.server_data.some(ep => !!(ep.link_m3u8 || ep.link_embed)))) { found = movie; break; }
        }
        if (!cancelled) setMatch(found ? { status: 'found', movie: found } : { status: 'missing' });
      } catch {
        if (!cancelled) setMatch({ status: 'error' });
      }
    };
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') void check();
    else {
      const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { observer.disconnect(); void check(); } }, { rootMargin: '250px' });
      observer.observe(node);
      return () => { cancelled = true; observer.disconnect(); };
    }
    return () => { cancelled = true; };
  }, [entry.title, attempt]);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { setVisible(true); observer.disconnect(); } }, { rootMargin: '200px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const moviePoster = match.status === 'found' ? match.movie.poster_url || match.movie.thumb_url : null;
  const verifiedSnapshotCover = entry.title === '#Zombie Sagashitemasu' ? 'https://img.anime-stats.net/62524.webp?1' : null;
  const candidates = [entry.image, verifiedSnapshotCover, moviePoster === FALLBACK_POSTER ? null : moviePoster, cover].filter((url): url is string => !!url && !brokenImages.includes(url));
  const poster = candidates[0];
  useEffect(() => {
    if (!visible || poster || cover) return;
    let cancelled = false;
    void findAnimeCover(entry.title).then(url => { if (!cancelled && url) setCover(url); });
    return () => { cancelled = true; };
  }, [visible, poster, cover, entry.title]);
  return (
    <article ref={cardRef} className="ranking-card group flex min-w-0 flex-col rounded-[27px] bg-[var(--rank-card)] p-3 shadow-[0_9px_25px_rgba(24,34,57,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(24,34,57,0.13)] sm:rounded-[30px] sm:p-3.5">
      <div className="flex items-start gap-3 px-1 pb-3 pt-1">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--rank-soft)] text-[11px] font-black text-[var(--rank-text)]">{String(entry.number).padStart(2, '0')}</span>
        <div className="min-w-0 flex-1"><a href={entry.url} target="_blank" rel="noopener noreferrer" title={`${entry.title} — xem trên Anime-Stats`} className="line-clamp-2 text-[15px] font-extrabold leading-[1.3] tracking-[-0.02em] text-[var(--rank-text)] hover:opacity-65 sm:text-base">{entry.title}</a><p className="mt-1 text-[11px] font-medium text-[var(--rank-muted)]">Thứ tự A–Z · #{entry.number}</p></div>
        <a href={entry.url} target="_blank" rel="noopener noreferrer" aria-label={`Xem ${entry.title} trên Anime-Stats`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--rank-soft)] text-[var(--rank-text)] transition hover:bg-[var(--rank-pill)] hover:text-[var(--terminal-accent-contrast)]"><ArrowUpRight size={16} /></a>
      </div>
      <div className="flex min-h-8 flex-wrap items-center gap-1.5 px-1 pb-3 text-[10px] font-bold tabular-nums text-[var(--rank-text)]">
        {entry.mal && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rank-soft)] px-2.5 py-1.5"><Star size={10} fill="currentColor" /> MAL {entry.mal}</span>}
        {entry.al && <span className="rounded-full bg-[var(--rank-soft)] px-2.5 py-1.5">AL {entry.al}</span>}
        {entry.kitsu && <span className="rounded-full bg-[var(--rank-soft)] px-2.5 py-1.5">Kitsu {entry.kitsu}</span>}
        {!entry.mal && !entry.al && !entry.kitsu && <span className="rounded-full bg-[var(--rank-soft)] px-2.5 py-1.5">Chưa có điểm</span>}
      </div>
      <div className="relative mt-auto aspect-[1.65] overflow-hidden sm:aspect-[1.45] rounded-[19px] bg-[var(--rank-soft)] sm:rounded-[22px]">
        {poster ? <img src={poster} alt={`Poster ${entry.title}`} loading="lazy" onError={() => setBrokenImages(previous => [...previous, poster])} className="absolute inset-0 h-full w-full object-cover object-[center_25%] transition duration-500 group-hover:scale-[1.04]" /> : <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--rank-soft)] text-[var(--rank-muted)]"><Clapperboard size={32} strokeWidth={1.3} /><span className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em]">Chưa có poster</span></div>}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-[var(--rank-card)]/95 px-3 py-2 text-[10px] font-black text-[var(--rank-text)] shadow-sm">#{String(entry.number).padStart(2, '0')}</span>
        <div className="absolute bottom-3 right-3 max-w-[calc(100%-1.5rem)]">
          {match.status === 'found' ? <button type="button" onClick={() => { setCurrentMovieSlug(match.movie.slug); router.push('/'); }} className="inline-flex min-h-10 items-center gap-3 rounded-full bg-[var(--rank-pill)] py-1 pl-4 pr-1.5 text-xs font-extrabold text-[var(--terminal-accent-contrast)] shadow-lg transition hover:brightness-95"><span>Xem phim</span><span className="rank-play-orb grid h-7 w-7 place-items-center rounded-full bg-[#171917] text-white"><Play size={12} fill="currentColor" /></span></button> : match.status === 'error' ? <button type="button" onClick={() => setAttempt(x => x + 1)} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[var(--rank-card)] px-3.5 text-xs font-bold text-[var(--rank-text)] shadow-md"><RefreshCw size={13} /> Thử lại nguồn phim</button> : match.status === 'missing' ? <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--rank-card)] px-3 text-[10px] font-bold text-[var(--rank-text)] shadow-md"><Info size={13} /> Chưa tìm thấy phim</span> : <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--rank-card)] px-3 text-[10px] font-bold text-[var(--rank-text)] shadow-md"><LoaderCircle size={13} className="animate-spin" /> Đang kiểm tra</span>}
        </div>
      </div>
    </article>
  );
}

function RankingContent() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [freshness, setFreshness] = useState<'live' | 'cached' | 'snapshot'>('live');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const filteredEntries = entries.filter(entry => normalize(entry.title).includes(normalize(query)) || String(entry.number) === query.trim().replace(/^#/, ''));
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/anime-ranking', { signal: controller.signal }).then(async res => {
      const data = await readJsonResponse(res, 'Không thể tải danh sách anime. Vui lòng thử lại sau.');
      if (!Array.isArray(data?.entries)) throw new Error('Dữ liệu bảng anime không hợp lệ. Vui lòng thử lại sau.');
      setEntries(data.entries); setFreshness(data.freshness === 'snapshot' || data.freshness === 'cached' ? data.freshness : 'live'); setUpdatedAt(typeof data.updatedAt === 'string' ? data.updatedAt : null); setError('');
    }).catch(err => { if (!controller.signal.aborted) setError(err.message || 'Không thể tải bảng anime.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  return (
    <div className="ranking-shell flex min-h-screen w-full bg-[var(--rank-bg)] font-sans text-[var(--rank-text)]">
      <Sidebar />
      <main className="relative ml-[104px] min-h-screen min-w-0 flex-1 max-lg:ml-0">
        <Header />
        <div className="mx-auto max-w-[1400px] px-4 pb-32 pt-[82px] sm:px-8 sm:pt-24 lg:px-10">
          <h1 className="sr-only">Danh sách anime đang chiếu</h1>
          <div className="mb-3 flex min-h-10 items-center justify-between gap-2">
            <div className="min-w-0" aria-live="polite">
              {!loading && !error && freshness !== 'live' && <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rank-card)]/75 px-3 py-2 text-[10px] font-bold text-[var(--rank-muted)]"><span className="rank-freshness-dot h-1.5 w-1.5 rounded-full bg-[#d69b36]" />{freshness === 'snapshot' ? 'Bản lưu Thu 2026' : 'Dữ liệu đã lưu'}</span>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={() => { setSearchOpen(open => !open); setInfoOpen(false); }} aria-label={searchOpen ? 'Đóng tìm kiếm' : 'Tìm anime'} aria-expanded={searchOpen} className="grid h-10 w-10 place-items-center rounded-full bg-[var(--rank-card)] text-[var(--rank-text)] shadow-sm transition hover:bg-[var(--rank-soft)]">{searchOpen ? <X size={17} /> : <Search size={17} />}</button>
              <button type="button" onClick={() => { setInfoOpen(open => !open); setSearchOpen(false); }} aria-label="Thông tin danh sách" aria-expanded={infoOpen} className="grid h-10 w-10 place-items-center rounded-full bg-[var(--rank-card)] text-[var(--rank-text)] shadow-sm transition hover:bg-[var(--rank-soft)]"><Info size={17} /></button>
            </div>
          </div>
          {searchOpen && <div className="relative mb-3"><Search aria-hidden="true" size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--rank-muted)]" /><input autoFocus aria-label="Tìm anime trong bảng" placeholder="Tìm tên hoặc số thứ tự…" value={query} onChange={event => setQuery(event.target.value)} className="h-11 w-full rounded-full border border-[var(--rank-border)] bg-[var(--rank-card)] pl-11 pr-10 text-sm text-[var(--rank-text)] outline-none focus:ring-2 focus:ring-[var(--rank-pill)]" />{query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setQuery('')} className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[var(--rank-muted)]"><X size={15} /></button>}</div>}
          {query && !searchOpen && <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[var(--rank-text)]">Kết quả cho “{query}” <button onClick={() => setQuery('')} className="rounded-full bg-[var(--rank-card)] px-3 py-1.5">Xóa lọc</button></div>}
          {infoOpen && <div className="mb-3 rounded-[20px] bg-[var(--rank-card)] p-4 text-xs leading-relaxed text-[var(--rank-muted)]"><p>Số thứ tự theo tên trên Anime-Stats, không phải xếp hạng theo điểm. Nút xem phim chỉ hiện khi tìm được phim trùng tên có tập trên Nguồn C.</p>{freshness !== 'live' && <p className="mt-2">Không kết nối được Anime-Stats. {freshness === 'snapshot' ? 'Đang dùng bản lưu Thu 2026; dữ liệu có thể đã thay đổi.' : `Đang dùng dữ liệu tải gần nhất${updatedAt ? ` (${new Date(updatedAt).toLocaleString('vi-VN')})` : ''}.`}</p>}<div className="mt-3 flex flex-wrap gap-3"><a href="https://anime-stats.net/anime/current-anime/boards" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[var(--rank-text)]">Xem nguồn <ExternalLink size={13} /></a>{freshness !== 'live' && <button type="button" onClick={() => { setLoading(true); setAttempt(x => x + 1); }} className="inline-flex items-center gap-1 font-bold text-[var(--rank-text)]"><RefreshCw size={13} /> Cập nhật lại</button>}</div></div>}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5 xl:grid-cols-3" aria-label="Đang tải danh sách anime" role="status">{Array.from({ length: 6 }, (_, i) => <div key={i} className="animate-pulse rounded-[27px] bg-[var(--rank-card)] p-3.5"><div className="mb-4 flex items-center gap-3"><div className="h-10 w-10 rounded-full bg-[var(--rank-soft)]" /><div className="flex flex-1 flex-col gap-2"><div className="h-4 w-3/4 rounded-full bg-[var(--rank-soft)]" /><div className="h-3 w-1/2 rounded-full bg-[var(--rank-soft)]" /></div></div><div className="mb-3 h-6 w-2/3 rounded-full bg-[var(--rank-soft)]" /><div className="aspect-[1.45] rounded-[22px] bg-[var(--rank-soft)]" /></div>)}</div>
          ) : error ? (
            <div role="alert" className="rounded-[22px] border border-[var(--rank-border)] bg-[var(--rank-card)] p-6"><p className="text-sm">{error}</p><button onClick={() => { setLoading(true); setAttempt(x => x + 1); }} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--rank-pill)] px-4 py-2 text-sm font-bold text-[var(--terminal-accent-contrast)]"><RefreshCw size={15} /> Thử lại</button></div>
          ) : filteredEntries.length === 0 ? (
            <div className="rounded-[22px] border border-[var(--rank-border)] bg-[var(--rank-card)] px-6 py-12 text-center"><Search size={24} className="mx-auto mb-3 text-[var(--rank-muted)]" /><p className="font-bold">Không tìm thấy anime phù hợp</p><p className="mt-1 text-sm text-[var(--rank-muted)]">Thử tên khác hoặc tìm theo số thứ tự.</p><button type="button" onClick={() => setQuery('')} className="mt-4 text-sm font-bold underline underline-offset-4">Xóa tìm kiếm</button></div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5 xl:grid-cols-3">{filteredEntries.map(entry => <RankingCard key={`${entry.number}-${entry.title}`} entry={entry} />)}</div>
          )}
        </div>
      </main>
      <BottomNav /><SidePanel /><WatchPartyPanel /><ScanModal /><NotificationModal />
    </div>
  );
}

export default function RankingPage() { return <Suspense fallback={null}><RankingContent /></Suspense>; }
