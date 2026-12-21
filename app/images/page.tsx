'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { fetchGalleryBatch, mergeUnique, type GalleryImage } from '@/lib/imageSources';
import { AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, Images, RefreshCw, Sparkles, X } from 'lucide-react';

const SOURCES = ['Nekosia', 'waifu.best', 'Nekos API', 'nekos.moe'] as const;

function CardImage({ image }: { image: GalleryImage }) {
  const sources = [...new Set([image.full, image.fullAlt, image.thumb].filter((value): value is string => !!value))];
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  if (failed || !sources[index]) return <div className="flex h-full items-center justify-center gap-2 text-sm text-white/60"><AlertTriangle size={18} /> Không thể tải ảnh này</div>;
  return <span className="image-card-reveal absolute inset-0 block overflow-hidden">
    <img src={sources[index]} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
    <span className="absolute inset-0 bg-black/30" aria-hidden="true" />
    <img src={sources[index]} alt={`Ảnh anime từ ${image.source}${image.artist ? `, tác giả ${image.artist}` : ''}`} className="relative h-full w-full object-contain" onError={() => { if (index + 1 < sources.length) setIndex(index + 1); else setFailed(true); }} />
  </span>;
}

function ImagesContent() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [nsfw, setNsfw] = useState(false);
  const [index, setIndex] = useState(0);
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
      return batch;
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
    setFilter('all');
    setNsfw(value => !value);
  };
  const next = useCallback(async () => {
    if (!current || loadingMore) return;
    if (index < visible.length - 1) { setIndex(index + 1); return; }
    const before = requestId.current;
    const batch = await load(true);
    if (!batch || requestId.current !== before + 1) return;
    const all = mergeUnique(images, batch);
    const nextVisible = filter === 'all' ? all : all.filter(image => image.source === filter);
    if (nextVisible.length > visible.length) setIndex(visible.length);
    else setError('Chưa có ảnh mới từ nguồn này. Hãy thử tải lại.');
  }, [current, filter, images, index, load, loadingMore, visible.length]);
  const previous = useCallback(() => setIndex(value => Math.max(0, value - 1)), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(target.tagName)) return;
      if (event.key === 'ArrowRight' || event.key === ' ') { event.preventDefault(); void next(); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); previous(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, previous]);

  const selectFilter = (source: string) => { setFilter(source); setIndex(0); setError(''); };
  const onTouchEnd = (event: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = event.changedTouches[0].clientX - touchStart.current.x;
    const dy = event.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      swiped.current = true;
      if (dx < 0) void next(); else previous();
    }
    touchStart.current = null;
  };

  return (
    <main className="fixed inset-0 flex flex-col overflow-hidden bg-[#080908] text-white [background-image:radial-gradient(ellipse_at_50%_36%,rgba(198,244,50,0.055),transparent_52%)]" aria-label="Bộ ảnh flashcard">
      <div className="mx-auto flex h-[100dvh] w-full max-w-3xl flex-col px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-6">
        <header className="relative flex h-12 shrink-0 items-center justify-between gap-2">
          <Link href="/" aria-label="Về trang chủ" title="Về trang chủ" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10"><X size={21} /></Link>
          <div className="absolute left-1/2 -translate-x-1/2 text-center"><h1 className="whitespace-nowrap text-sm font-bold tracking-wide sm:text-base">Ảnh khám phá</h1><p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40">Bộ sưu tập của bạn</p></div>
          <button type="button" role="switch" aria-checked={nsfw} onClick={toggleNsfw} title="Chế độ nội dung người lớn" className="relative z-10 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 text-[11px] font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]">NSFW <span aria-hidden="true" className={`relative h-4 w-7 rounded-full transition-colors ${nsfw ? 'bg-[var(--terminal-accent)]' : 'bg-white/30'}`}><span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-transform ${nsfw ? 'translate-x-3.5' : 'translate-x-0.5'}`} /></span></button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 py-2">
          {loading ? <div role="status" className="grid aspect-square w-[min(92vw,max(120px,calc(100dvh-265px)),680px)] place-items-center rounded-[20%] bg-[#171717] text-sm text-white/65"><div className="flex flex-col items-center gap-3"><RefreshCw className="animate-spin" size={24} /> Đang tải ảnh...</div></div> : !current ? <div className="flex aspect-square w-[min(92vw,max(120px,calc(100dvh-265px)),680px)] flex-col items-center justify-center gap-4 rounded-[20%] bg-[#171717] px-6 text-center"><Images size={34} className="text-white/45" /><p className="text-sm font-semibold text-white/70">{error || 'Chưa có ảnh từ nguồn này. Hãy tải thêm ảnh nhé.'}</p><button onClick={() => void load(images.length > 0)} disabled={loadingMore} className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black disabled:opacity-50">{loadingMore ? 'Đang tải...' : 'Thử lại'}</button></div> : <>
            <div onTouchStart={event => { swiped.current = false; touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchEnd={onTouchEnd} className="aspect-square w-[min(92vw,max(120px,calc(100dvh-265px)),680px)] shrink-0">
              <button type="button" onClick={() => { if (swiped.current) { swiped.current = false; return; } void next(); }} aria-label="Ảnh tiếp theo" disabled={loadingMore} className="relative block h-full w-full overflow-hidden rounded-[20%] border border-white/10 bg-[#171717] shadow-[0_24px_80px_rgba(0,0,0,0.6)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-[var(--terminal-accent)] disabled:opacity-75"><CardImage key={current.id} image={current} />
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 to-transparent" />
                <span className="absolute left-[9%] top-[8%] rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[10px] font-bold tracking-wide text-white backdrop-blur-md">{current.source}</span>
                <span className="absolute right-[9%] top-[8%] rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[10px] font-bold tabular-nums text-white backdrop-blur-md">{index + 1} / {visible.length}</span>
                <span className="absolute bottom-[8%] left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/35 px-3 py-1.5 text-[10px] font-semibold text-white/90 backdrop-blur-md"><Sparkles size={12} /> Chạm để khám phá</span>
                {loadingMore && <span className="absolute inset-0 grid place-items-center bg-black/40"><RefreshCw size={28} className="animate-spin" /></span>}</button>
            </div>
            <div className="flex h-9 max-w-[90vw] items-center justify-center gap-2.5 text-center"><div className="min-w-0"><p className="truncate text-xs font-bold text-white/85">{current.artist || 'Tác giả chưa rõ'}</p><p className="mt-0.5 text-[10px] font-medium text-white/40">Vuốt hoặc chạm ảnh để chuyển</p></div>{current.href && <a href={current.href} target="_blank" rel="noopener noreferrer" aria-label="Xem nguồn ảnh" title="Xem nguồn ảnh" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/15"><ArrowUpRight size={15} /></a>}</div>
          </>}
        </div>

        <div className="flex shrink-0 flex-col items-center gap-3 pb-1 sm:gap-4">
          {current && !loading && <>
            {error && <p role="status" className="max-w-sm text-center text-xs text-white/70">{error}</p>}
            <div className="flex items-center justify-center gap-6 sm:gap-9">
              <button type="button" onClick={previous} disabled={index === 0 || loadingMore} aria-label="Ảnh trước" className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white transition hover:bg-white/15 disabled:opacity-30"><ArrowLeft size={20} /></button>
              <button type="button" onClick={() => void next()} disabled={loadingMore} aria-label="Ảnh tiếp theo" className="grid h-16 w-16 place-items-center rounded-full border-[5px] border-white/25 bg-white text-black shadow-[0_0_0_4px_rgba(255,255,255,0.07)] transition hover:scale-105 active:scale-95 disabled:opacity-60 sm:h-20 sm:w-20">{loadingMore ? <RefreshCw size={24} className="animate-spin" /> : <ArrowRight size={24} />}</button>
              <a href={current.full || current.thumb} target="_blank" rel="noopener noreferrer" aria-label="Mở ảnh gốc" title="Mở ảnh gốc" className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white transition hover:bg-white/15"><ArrowUpRight size={20} /></a>
            </div>
          </>}
          <label className="relative inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] pl-3 pr-3 text-xs font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)]"><Images size={14} /></span><span className="text-white/60">Nguồn</span><select aria-label="Lọc nguồn ảnh" disabled={loadingMore} value={filter} onChange={event => selectFilter(event.target.value)} className="max-w-[145px] bg-transparent py-2 pr-2 text-sm font-bold text-white outline-none"><option className="bg-[#202020]" value="all">Tất cả</option>{(nsfw ? ['waifu.best'] : SOURCES).map(source => <option className="bg-[#202020]" key={source} value={source}>{source}</option>)}</select></label>
        </div>
      </div>
    </main>
  );
}

export default function ImagesPage() {
  return <Suspense fallback={<div className="fixed inset-0 bg-[#0b0b0b]" />}><ImagesContent /></Suspense>;
}
