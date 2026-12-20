'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Clapperboard, ExternalLink, Info, LoaderCircle, Play, RefreshCw, Search, Star, Trophy, X } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { SidePanel } from '@/components/SidePanel';
import { ScanModal } from '@/components/ScanModal';
import { NotificationModal } from '@/components/NotificationModal';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';
import { useAppContext } from '@/lib/store';
import { readJsonResponse } from '@/lib/http';
import { fetchMovieDetails, getApiItems, isApiSuccess, normalizeMovies, onImgError, searchMovies, type Movie } from '@/lib/api';

type Entry = { number: number; title: string; url: string; mal: string | null; al: string | null; kitsu: string | null; image: string | null };
type Match = { status: 'waiting' | 'checking' | 'missing' | 'error' } | { status: 'found'; movie: Movie };

// Compare the whole title, not a substring: a different season or remake must not
// silently link to the wrong film. Missing aliases may be searched manually.
const normalize = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function RankingCard({ entry }: { entry: Entry }) {
  const [match, setMatch] = useState<Match>({ status: 'waiting' });
  const [attempt, setAttempt] = useState(0);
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

  const poster = match.status === 'found' ? match.movie.poster_url || match.movie.thumb_url : entry.image;
  return (
    <article ref={cardRef} className="group flex min-h-[168px] gap-3.5 rounded-[22px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-3 shadow-[0_8px_24px_rgba(0,0,0,0.035)] transition duration-300 hover:-translate-y-0.5 hover:border-[var(--terminal-border-strong)] hover:shadow-[0_16px_36px_rgba(0,0,0,0.09)] sm:min-h-[184px] sm:gap-4 sm:p-3.5">
      <div className="relative w-[92px] shrink-0 overflow-hidden rounded-[15px] bg-[var(--terminal-bg-2)] sm:w-[106px]">
        {poster ? (
          <img src={poster} alt="" loading="lazy" onError={onImgError} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-[var(--terminal-panel-2)] text-[var(--terminal-ink-muted)]">
            <div className="absolute -right-8 -top-7 h-24 w-24 rounded-full bg-[var(--terminal-green-tint)]" />
            <Clapperboard size={27} strokeWidth={1.4} className="relative opacity-60" />
            <span className="relative mt-2 text-[9px] font-black uppercase tracking-[0.18em] opacity-60">Anime</span>
          </div>
        )}
        <span className="absolute left-2 top-2 rounded-lg bg-[var(--terminal-accent)] px-2 py-1 text-[11px] font-black tabular-nums text-[var(--terminal-accent-contrast)] shadow-sm">#{String(entry.number).padStart(2, '0')}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start py-0.5">
        <a href={entry.url} target="_blank" rel="noopener noreferrer" title={`${entry.title} — xem trên Anime-Stats`} className="line-clamp-3 text-[14px] font-extrabold leading-[1.4] text-[var(--terminal-ink)] transition hover:opacity-70 focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)] sm:text-[15px]">{entry.title} <ArrowUpRight className="inline opacity-45" size={13} /></a>
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-bold tabular-nums text-[var(--terminal-ink-muted)]">
          {entry.mal && <span className="inline-flex items-center gap-1 rounded-md bg-[var(--terminal-green-tint)] px-2 py-1 text-[var(--terminal-ink)]"><Star size={11} fill="currentColor" /> MAL {entry.mal}</span>}
          {entry.al && <span className="rounded-md bg-[var(--terminal-bg-2)] px-2 py-1">AL {entry.al}</span>}
          {entry.kitsu && <span className="rounded-md bg-[var(--terminal-bg-2)] px-2 py-1">Kitsu {entry.kitsu}</span>}
          {!entry.mal && !entry.al && !entry.kitsu && <span className="rounded-md bg-[var(--terminal-bg-2)] px-2 py-1">Chưa có điểm</span>}
        </div>
        <div className="mt-auto pt-3">
          {match.status === 'found' ? (
            <button type="button" onClick={() => { setCurrentMovieSlug(match.movie.slug); router.push('/'); }} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-3.5 text-[11px] font-extrabold text-[var(--terminal-accent-contrast)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--terminal-accent)]"><Play size={13} fill="currentColor" /> Xem phim</button>
          ) : match.status === 'error' ? (
            <button type="button" onClick={() => setAttempt(x => x + 1)} className="inline-flex min-h-9 items-center gap-1.5 text-left text-[11px] font-bold text-[var(--terminal-ink-muted)] underline underline-offset-2 hover:text-[var(--terminal-ink)]"><RefreshCw size={13} /> Lỗi kiểm tra · Thử lại</button>
          ) : match.status === 'missing' ? (
            <span className="inline-flex min-h-9 items-center gap-1.5 text-[11px] font-semibold leading-snug text-[var(--terminal-ink-muted)]"><Info size={13} className="shrink-0" /> Chưa tìm thấy phim trùng tên</span>
          ) : (
            <span className="inline-flex min-h-9 items-center gap-1.5 text-[11px] font-semibold text-[var(--terminal-ink-muted)]"><LoaderCircle size={13} className="animate-spin" /> Đang kiểm tra nguồn phim</span>
          )}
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
    <div className="flex min-h-screen w-full bg-[var(--terminal-bg-2)] font-sans text-[var(--terminal-ink)]">
      <Sidebar />
      <main className="relative ml-[104px] min-h-screen min-w-0 flex-1 max-lg:ml-0">
        <Header />
        <div className="mx-auto max-w-[1400px] px-4 pb-32 pt-[82px] sm:px-8 sm:pt-24 lg:px-10">
          <section className="relative overflow-hidden rounded-[26px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-5 py-6 sm:px-8 sm:py-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[var(--terminal-green-tint)] blur-2xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 right-[12%] h-40 w-40 rounded-full border-[28px] border-[var(--terminal-green-tint)]" />
            <div className="relative flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-[650px]">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--terminal-ink)]"><Trophy size={13} /> Anime-Stats <span className="h-1 w-1 rounded-full bg-[var(--terminal-ink-muted)]" /> Current anime</div>
                <h1 className="text-[30px] font-black leading-[1.1] tracking-[-0.04em] sm:text-[42px]">Bảng xếp hạng <span className="whitespace-nowrap">anime<span className="text-[var(--terminal-accent)]">.</span></span></h1>
                <p className="mt-3 max-w-[540px] text-[13px] leading-relaxed text-[var(--terminal-ink-muted)] sm:text-sm">Khám phá anime đang chiếu, xem điểm cộng đồng và tìm phim có sẵn để thưởng thức.</p>
              </div>
              <a href="https://anime-stats.net/anime/current-anime/boards" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] px-4 text-xs font-bold transition hover:bg-[var(--terminal-bg-2)]">Xem nguồn <ExternalLink size={14} /></a>
            </div>
          </section>

          {!loading && !error && freshness !== 'live' && (
            <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-4 py-3 text-xs leading-relaxed text-[var(--terminal-ink-muted)] sm:text-sm">
              <span className="flex items-start gap-2"><Info size={16} className="mt-0.5 shrink-0" />{freshness === 'snapshot' ? 'Không kết nối được Anime-Stats. Đang hiển thị bản lưu mùa Thu 2026; dữ liệu có thể đã thay đổi.' : `Không kết nối được Anime-Stats. Đang hiển thị dữ liệu tải gần nhất${updatedAt ? ` (${new Date(updatedAt).toLocaleString('vi-VN')})` : ''}.`}</span>
              <button type="button" onClick={() => { setLoading(true); setAttempt(x => x + 1); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--terminal-bg-2)] px-3 font-bold text-[var(--terminal-ink)] hover:opacity-75"><RefreshCw size={13} /> Cập nhật lại</button>
            </div>
          )}

          <div className="mb-4 mt-7 flex flex-wrap items-end justify-between gap-4">
            <div><p className="mb-1 text-[10px] font-black uppercase tracking-[0.18em] text-[var(--terminal-ink-muted)]">Danh sách hiện hành</p><h2 className="text-xl font-black tracking-tight">Khám phá anime <span className="ml-1 text-sm font-bold text-[var(--terminal-ink-muted)]">{!loading && !error ? `(${filteredEntries.length})` : ''}</span></h2></div>
            <div className="relative w-full sm:max-w-[290px]">
              <Search aria-hidden="true" size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--terminal-ink-muted)]" />
              <input aria-label="Tìm anime trong bảng" placeholder="Tìm tên hoặc số thứ tự…" value={query} onChange={event => setQuery(event.target.value)} className="h-11 w-full rounded-full border border-[var(--terminal-border)] bg-[var(--terminal-panel)] pl-11 pr-10 text-sm text-[var(--terminal-ink)] outline-none transition placeholder:text-[var(--terminal-ink-muted)] focus:border-[var(--terminal-accent)] focus:ring-2 focus:ring-[var(--terminal-green-tint)]" />
              {query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setQuery('')} className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[var(--terminal-ink-muted)] hover:bg-[var(--terminal-bg-2)]"><X size={15} /></button>}
            </div>
          </div>
          <p className="mb-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--terminal-ink-muted)]"><Info size={14} className="shrink-0" /> Số thứ tự theo tên trên Anime-Stats, không phải theo điểm. Nút xem phim chỉ hiện khi tìm thấy phim trùng tên có tập trên Nguồn C.</p>
          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Đang tải danh sách anime" role="status">{Array.from({ length: 6 }, (_, i) => <div key={i} className="flex h-[168px] animate-pulse gap-4 rounded-[22px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-3"><div className="w-[92px] rounded-[15px] bg-[var(--terminal-bg-2)]" /><div className="flex flex-1 flex-col gap-3 py-2"><div className="h-4 w-4/5 rounded-full bg-[var(--terminal-bg-2)]" /><div className="h-3 w-3/5 rounded-full bg-[var(--terminal-bg-2)]" /><div className="mt-auto h-8 w-24 rounded-full bg-[var(--terminal-bg-2)]" /></div></div>)}</div>
          ) : error ? (
            <div role="alert" className="rounded-[22px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-6"><p className="text-sm">{error}</p><button onClick={() => { setLoading(true); setAttempt(x => x + 1); }} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-4 py-2 text-sm font-bold text-[var(--terminal-accent-contrast)]"><RefreshCw size={15} /> Thử lại</button></div>
          ) : filteredEntries.length === 0 ? (
            <div className="rounded-[22px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-6 py-12 text-center"><Search size={24} className="mx-auto mb-3 text-[var(--terminal-ink-muted)]" /><p className="font-bold">Không tìm thấy anime phù hợp</p><p className="mt-1 text-sm text-[var(--terminal-ink-muted)]">Thử tên khác hoặc tìm theo số thứ tự.</p><button type="button" onClick={() => setQuery('')} className="mt-4 text-sm font-bold underline underline-offset-4">Xóa tìm kiếm</button></div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{filteredEntries.map(entry => <RankingCard key={`${entry.number}-${entry.title}`} entry={entry} />)}</div>
          )}
        </div>
      </main>
      <BottomNav /><SidePanel /><WatchPartyPanel /><ScanModal /><NotificationModal />
    </div>
  );
}

export default function RankingPage() { return <Suspense fallback={null}><RankingContent /></Suspense>; }
