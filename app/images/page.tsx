'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { fetchGalleryBatch, mergeUnique, type GalleryImage } from '@/lib/imageSources';
import { AlertTriangle, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, House, Images, RefreshCw, RotateCw, Sparkles } from 'lucide-react';

const SOURCES = ['Nekosia', 'waifu.best', 'Nekos API', 'nekos.moe'] as const;

function CardImage({ image }: { image: GalleryImage }) {
  const sources = [...new Set([image.full, image.fullAlt, image.thumb].filter((value): value is string => !!value))];
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  if (failed || !sources[index]) return <div className="flex h-full items-center justify-center gap-2 text-sm text-white/60"><AlertTriangle size={18} /> Không thể tải ảnh này</div>;
  return <img src={sources[index]} alt={`Ảnh anime từ ${image.source}${image.artist ? `, tác giả ${image.artist}` : ''}`} className="h-full w-full object-contain" onError={() => { if (index + 1 < sources.length) setIndex(index + 1); else setFailed(true); }} />;
}

function ImagesContent() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [nsfw, setNsfw] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const busy = useRef(false);
  const requestId = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const visible = useMemo(() => filter === 'all' ? images : images.filter(image => image.source === filter), [images, filter]);
  const current = visible[index];

  const load = useCallback(async (append: boolean) => {
    if (busy.current) return;
    busy.current = true;
    const request = ++requestId.current;
    if (append) setLoadingMore(true); else setLoading(true);
    setError('');
    try {
      const batch = await fetchGalleryBatch(nsfw);
      if (request !== requestId.current) return;
      if (!batch.length) setError(append ? 'Chưa tải thêm được ảnh. Hãy thử lại nhé.' : 'Không tải được ảnh. Hãy kiểm tra kết nối và thử lại.');
      else setImages(previous => append ? mergeUnique(previous, batch) : mergeUnique([], batch));
    } catch {
      if (request !== requestId.current) return;
      setError(append ? 'Chưa tải thêm được ảnh. Hãy thử lại nhé.' : 'Không tải được ảnh. Hãy kiểm tra kết nối và thử lại.');
    } finally {
      if (request !== requestId.current) return;
      setLoading(false);
      setLoadingMore(false);
      busy.current = false;
    }
  }, [nsfw]);

  useEffect(() => { void load(false); }, [load]);

  const toggleNsfw = () => {
    if (!nsfw && !window.confirm("Nội dung NSFW chỉ dành cho người từ 18 tuổi trở lên. Bạn xác nhận mình đủ 18 tuổi?")) return;
    requestId.current++;
    busy.current = false;
    setLoading(true);
    setLoadingMore(false);
    setImages([]);
    setError('');
    setIndex(0);
    setFlipped(false);
    setFilter('all');
    setNsfw(value => !value);
  };
  const move = useCallback((direction: number) => {
    setIndex(previous => Math.max(0, Math.min(visible.length - 1, previous + direction)));
    setFlipped(false);
  }, [visible.length]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(target.tagName)) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
      if (event.key === ' ' && current) { event.preventDefault(); setFlipped(value => !value); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, current]);

  const selectFilter = (source: string) => { setFilter(source); setIndex(0); setFlipped(false); };
  const onTouchEnd = (event: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = event.changedTouches[0].clientX - touchStart.current.x;
    const dy = event.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped.current = true; move(dx < 0 ? 1 : -1); }
    touchStart.current = null;
  };

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#0b0b0b] text-white" aria-label="Bộ ảnh flashcard">
      {/* Các điều khiển nổi, không dùng thanh điều hướng của ứng dụng. */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-black/65 to-transparent px-3 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-5">
        <Link href="/" className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-black/45 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/15 sm:text-sm"><House size={16} /> Về trang chủ</Link>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          <button type="button" role="switch" aria-checked={nsfw} onClick={toggleNsfw} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3 py-2 text-xs font-bold text-white backdrop-blur-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime-300" title="Chế độ nội dung người lớn">NSFW <span aria-hidden="true" className={`relative h-5 w-9 rounded-full transition-colors ${nsfw ? 'bg-[var(--terminal-accent)]' : 'bg-white/30'}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${nsfw ? 'translate-x-[18px]' : 'translate-x-0.5'}`} /></span></button>
          <label className="sr-only" htmlFor="image-source">Lọc nguồn ảnh</label>
          <select id="image-source" value={filter} onChange={event => selectFilter(event.target.value)} className="max-w-[120px] rounded-full border border-white/15 bg-[#171717]/90 px-3 py-2.5 text-xs font-bold text-white outline-none backdrop-blur-md focus-visible:ring-2 focus-visible:ring-lime-300 sm:max-w-none sm:text-sm">
            <option value="all">Tất cả nguồn</option>{(nsfw ? ['waifu.best'] : SOURCES).map(source => <option key={source} value={source}>{source}</option>)}
          </select>
          <button onClick={() => void load(true)} disabled={loading || loadingMore} aria-label="Tải thêm ảnh" title="Tải thêm ảnh" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-md transition hover:bg-white/15 disabled:opacity-50"><RefreshCw size={17} className={loadingMore ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      {loading ? <div role="status" className="absolute inset-0 grid place-items-center"><div className="flex flex-col items-center gap-3 text-sm text-white/65"><RefreshCw className="animate-spin" size={26} /> Đang tải ảnh...</div></div> : !current ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center"><Images size={36} className="text-white/45" /><p className="max-w-sm text-sm font-semibold text-white/70">{error || 'Chưa có ảnh từ nguồn này. Hãy tải thêm ảnh nhé.'}</p><button onClick={() => void load(images.length > 0)} disabled={loadingMore} className="rounded-full bg-[var(--terminal-accent)] px-6 py-3 text-sm font-bold text-[var(--terminal-accent-contrast)] disabled:opacity-50">{loadingMore ? 'Đang tải...' : 'Thử lại'}</button></div> : (
        <>
          <div className="absolute inset-0" onTouchStart={event => { swiped.current = false; touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchEnd={onTouchEnd}>
            <button type="button" onClick={() => { if (swiped.current) { swiped.current = false; return; } setFlipped(value => !value); }} aria-label={flipped ? 'Lật về mặt ảnh' : 'Lật thẻ xem thông tin'} aria-pressed={flipped} className="absolute inset-0 block h-full w-full overflow-hidden bg-[#111] text-left focus-visible:outline focus-visible:outline-4 focus-visible:outline-[var(--terminal-accent)]">
              {!flipped ? <>
                <div className="absolute inset-0 bg-gradient-to-br from-[#282d25] to-[#0b0b0b]" />
                <div className="absolute inset-0"><CardImage key={current.id} image={current} /></div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-black via-black/50 to-transparent" />
              </> : <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-[#1b1e19] px-7 pb-48 pt-28 sm:px-12"><div className="w-full max-w-xl"><div className="mb-10 flex items-center justify-between"><span className="text-xs font-black uppercase tracking-[0.2em] text-[#c5f367]">Mặt sau / Thông tin</span><RotateCw size={22} className="text-white/60" /></div><Sparkles size={34} className="mb-6 text-[#c5f367]" /><p className="text-xs font-bold uppercase tracking-widest text-white/45">Tác giả</p><h2 className="mt-3 break-words text-4xl font-black sm:text-5xl">{current.artist || 'Chưa rõ tác giả'}</h2><div className="mt-8 h-px bg-white/15" /><p className="mt-7 text-xs font-bold uppercase tracking-widest text-white/45">Nguồn ảnh</p><p className="mt-2 text-xl font-bold">{current.source}</p>{current.tags && current.tags.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{current.tags.slice(0, 6).map(tag => <span key={tag} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70">#{tag}</span>)}</div>}<p className="mt-10 text-xs text-white/50">Chạm để quay lại mặt ảnh</p></div></div>}
            </button>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto w-full max-w-4xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-7">
            <div className="pointer-events-auto mb-4 flex items-end justify-between gap-4">
              <div className="min-w-0"><span className="inline-block rounded-full bg-[var(--terminal-accent)] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[var(--terminal-accent-contrast)]">{current.source}</span><p className="mt-2 truncate text-xl font-black drop-shadow-lg sm:text-2xl">{current.artist || 'Tác giả chưa rõ'}</p><p className="mt-1 flex items-center gap-1.5 text-xs text-white/70"><RotateCw size={13} /> Chạm để lật · Vuốt để chuyển</p></div>
              <div className="flex shrink-0 gap-2"><a href={current.full || current.thumb} target="_blank" rel="noopener noreferrer" aria-label="Mở ảnh gốc" title="Mở ảnh gốc" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md hover:bg-white/15"><ArrowDownToLine size={18} /></a>{current.href && <a href={current.href} target="_blank" rel="noopener noreferrer" aria-label="Xem nguồn ảnh" title="Xem nguồn ảnh" className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md hover:bg-white/15"><ArrowUpRight size={18} /></a>}</div>
            </div>
            {error && <p role="status" className="pointer-events-auto mb-2 text-xs text-white/80">{error}</p>}
            <div className="pointer-events-auto flex items-center gap-3"><button onClick={() => move(-1)} disabled={index === 0} aria-label="Ảnh trước" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md hover:bg-white/15 disabled:opacity-30"><ArrowLeft size={19} /></button><div className="flex min-w-0 flex-1 flex-col gap-2"><div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-white/70"><span>Thẻ {index + 1} / {visible.length}</span><span className="hidden sm:inline">← → chuyển thẻ · Phím cách để lật</span></div><div className="h-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[var(--terminal-accent)] transition-all" style={{ width: `${((index + 1) / visible.length) * 100}%` }} /></div></div>{index === visible.length - 1 ? <button onClick={() => void load(true)} disabled={loadingMore} aria-label="Tải thêm ảnh" title="Tải thêm ảnh" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] disabled:opacity-50"><RefreshCw size={19} className={loadingMore ? 'animate-spin' : ''} /></button> : <button onClick={() => move(1)} aria-label="Ảnh tiếp theo" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] hover:brightness-105"><ArrowRight size={19} /></button>}</div>
          </div>
        </>
      )}
    </main>
  );
}

export default function ImagesPage() {
  return <Suspense fallback={<div className="fixed inset-0 bg-[#0b0b0b]" />}><ImagesContent /></Suspense>;
}
