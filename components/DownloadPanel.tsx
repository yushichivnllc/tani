'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, ArrowUpRight, Clapperboard, Download, FolderOpen, Search, Trash2, X } from 'lucide-react';
import { FALLBACK_POSTER, onImgError, resolveImage } from '@/lib/api';
import { useAppContext } from '@/lib/store';
import { filterDownloadHistory } from '@/lib/download-history';

/** Download history contains metadata, not file handles or a playable offline library. */
export function DownloadPanel({ onClose }: { onClose: () => void }) {
  const { downloads, removeFromList, setCurrentMovieSlug } = useAppContext();
  const [query, setQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  const router = useRouter();
  const pathname = usePathname();
  const items = useMemo(() => filterDownloadHistory(downloads, query), [downloads, query]);

  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return; }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const controls = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href]'));
      if (!controls.length) return;
      if (event.shiftKey && (document.activeElement === controls[0] || document.activeElement === panelRef.current)) { event.preventDefault(); controls[controls.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = previousOverflow; if (previousFocus?.isConnected) previousFocus.focus(); };
  }, []);

  if (typeof document === 'undefined') return null;
  const openMovie = (slug: string) => {
    setCurrentMovieSlug(slug);
    onClose();
    if (pathname !== '/') router.push('/');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return createPortal(
    <div className="fixed inset-0 z-[3000] flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <aside ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="downloads-title" tabIndex={-1} onClick={event => event.stopPropagation()} className="download-panel flex h-[100dvh] w-full max-w-[640px] flex-col overflow-hidden border-l border-[var(--terminal-border)] bg-[var(--terminal-bg)] text-[var(--terminal-ink)] shadow-[-20px_0_70px_rgba(0,0,0,0.25)] outline-none">
        <header className="shrink-0 border-b border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)]"><Download size={20} /></span>
            <div className="min-w-0 flex-1">
              <h2 id="downloads-title" className="text-xl font-black leading-tight tracking-tight sm:text-2xl">Đã tải xuống</h2>
              <p className="mt-0.5 text-xs text-[var(--terminal-ink-muted)]">Lịch sử trên thiết bị · {downloads.length} lượt tải</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Đóng danh sách tải xuống" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--terminal-border)] text-[var(--terminal-ink)] transition hover:bg-[var(--terminal-bg-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--terminal-accent)]"><X size={20} /></button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-8 sm:pt-7">
          <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-[0.16em] text-[var(--terminal-ink-muted)]">Thư viện của bạn</p><h3 className="mt-1 text-xl font-black tracking-tight">Lịch sử tải</h3></div><span className="shrink-0 rounded-full bg-[var(--terminal-panel)] px-3 py-1.5 text-xs font-bold text-[var(--terminal-ink-muted)]" aria-live="polite">{items.length} mục</span></div>
          {downloads.length > 0 && <div className="relative mb-4"><Search size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--terminal-ink-muted)]" /><input value={query} onChange={event => { setQuery(event.target.value); setConfirmDelete(null); }} aria-label="Tìm trong lịch sử tải" placeholder="Tìm theo tên phim hoặc tập" className="h-12 w-full rounded-[16px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] pl-11 pr-11 text-sm text-[var(--terminal-ink)] outline-none placeholder:text-[var(--terminal-ink-muted)] focus:ring-2 focus:ring-[var(--terminal-accent)]" />{query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setQuery('')} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[var(--terminal-ink-muted)] hover:bg-[var(--terminal-bg-2)]"><X size={15} /></button>}</div>}
          <p role="status" aria-live="polite" className="sr-only">{notice}</p>
          {downloads.length === 0 ? (
            <div className="download-empty overflow-hidden rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-6 py-10 text-center sm:py-12">
              <div aria-hidden="true" className="relative mx-auto mb-5 grid h-24 w-24 place-items-center"><span className="absolute inset-1 rotate-[-12deg] rounded-[23px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)]" /><span className="absolute inset-1 rotate-[8deg] rounded-[23px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)]" /><span className="relative grid h-20 w-20 place-items-center rounded-[22px] bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)]"><FolderOpen size={35} strokeWidth={1.8} /></span></div>
              <p className="text-xl font-black tracking-tight">Chưa có lượt tải nào</p><p className="mx-auto mt-2 max-w-[290px] text-sm leading-relaxed text-[var(--terminal-ink-muted)]">Khi phim hỗ trợ tải trực tiếp, các lượt tải của bạn sẽ xuất hiện tại đây.</p>
              <button type="button" onClick={() => { onClose(); if (pathname !== '/') router.push('/'); else window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="mt-5 inline-flex min-h-11 items-center gap-3 rounded-full bg-[var(--terminal-accent)] px-5 text-sm font-black text-[var(--terminal-accent-contrast)] transition hover:brightness-95">Khám phá phim <ArrowRight size={16} /></button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-6 py-10 text-center"><Search size={25} className="mx-auto mb-3 text-[var(--terminal-ink-muted)]" /><p className="font-black">Không tìm thấy kết quả</p><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Thử một tên phim hoặc tập khác.</p><button type="button" onClick={() => setQuery('')} className="mt-4 rounded-full bg-[var(--terminal-bg-2)] px-4 py-2 text-xs font-bold">Xóa tìm kiếm</button></div>
          ) : (
            <div role="list" aria-label="Danh sách lịch sử tải" className="space-y-3">{items.map(({ item, index }) => (
              <article role="listitem" key={`${item.slug}-${item.epName || ''}-${index}`} className="download-entry overflow-hidden rounded-[22px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] shadow-[0_8px_28px_rgba(0,0,0,0.045)] transition hover:border-[var(--terminal-border-strong)]">
                <div className="flex items-stretch gap-3 p-3 sm:gap-4 sm:p-3.5">
                  <button type="button" onClick={() => openMovie(item.slug)} aria-label={`Mở trang phim ${item.name}`} className="relative h-[108px] w-[78px] shrink-0 overflow-hidden rounded-[14px] bg-[var(--terminal-bg-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]"><img src={resolveImage(item.thumb_url) || FALLBACK_POSTER} alt="" onError={onImgError} className="h-full w-full object-cover" /><span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" /></button>
                  <div className="flex min-w-0 flex-1 flex-col items-start justify-center"><span className="mb-1.5 rounded-full bg-[var(--terminal-bg-2)] px-2.5 py-1 text-[10px] font-bold text-[var(--terminal-ink-muted)]">{item.epName || 'Phim'}</span><button type="button" onClick={() => openMovie(item.slug)} className="line-clamp-2 text-left text-[15px] font-black leading-snug text-[var(--terminal-ink)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]">{item.name}</button><p className="mt-1 text-[11px] font-medium text-[var(--terminal-ink-muted)]">{item.time && item.time !== 'Đã tải hôm nay' ? item.time : 'Lượt tải đã lưu'}</p></div>
                  <button type="button" onClick={() => { setNotice(''); setConfirmDelete(index); }} aria-label={`Xóa ${item.name}${item.epName ? ` ${item.epName}` : ''} khỏi lịch sử tải`} title="Xóa khỏi lịch sử tải" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--terminal-border)] text-[var(--terminal-ink-muted)] transition hover:bg-[var(--terminal-bg-2)] hover:text-[var(--terminal-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]"><Trash2 size={16} /></button>
                </div>
                {confirmDelete === index ? <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] px-4 py-3"><p className="text-xs font-bold">Xóa khỏi lịch sử tải?</p><div className="flex gap-2"><button type="button" onClick={() => setConfirmDelete(null)} className="min-h-9 rounded-full bg-[var(--terminal-panel)] px-4 text-xs font-bold">Hủy</button><button type="button" onClick={() => { removeFromList('downloads', index); setConfirmDelete(null); setNotice(`Đã xóa ${item.name} khỏi lịch sử tải.`); }} className="min-h-9 rounded-full bg-[var(--terminal-ink)] px-4 text-xs font-bold text-[var(--terminal-panel)]">Xóa mục</button></div></div> : <div className="flex items-center justify-between gap-2 border-t border-[var(--terminal-border)] px-4 py-2.5"><span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--terminal-ink-muted)]">Lượt tải đã ghi nhận</span><button type="button" onClick={() => openMovie(item.slug)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[var(--terminal-accent)] px-4 text-xs font-black text-[var(--terminal-accent-contrast)] transition hover:brightness-95">Trang phim <ArrowUpRight size={14} /></button></div>}
              </article>
            ))}</div>
          )}
          <div className="mt-5 flex items-start gap-3 rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--terminal-bg-2)] text-[var(--terminal-ink-muted)]"><Clapperboard size={17} /></span><p className="text-xs leading-relaxed text-[var(--terminal-ink-muted)]">Danh sách chỉ lưu lịch sử. Tệp nằm trong thư mục tải xuống của trình duyệt; xóa mục ở đây không xóa tệp.</p></div>
        </div>
      </aside>
    </div>, document.body
  );
}
