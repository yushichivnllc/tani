'use client';

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check, MousePointer2, Sparkles, X } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import type { InterfaceStyle } from '@/lib/interface-style';

/** A local, free collection of interface styles; no account or purchase required. */
export function StyleStore({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { interfaceStyle, setInterfaceStyle } = useAppContext();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return; }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex="0"]'));
      if (!controls.length) return;
      if (event.shiftKey && (document.activeElement === controls[0] || document.activeElement === dialogRef.current)) { event.preventDefault(); controls[controls.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = previousOverflow; previousFocus?.focus(); };
  }, [open]);
  if (!open || typeof document === 'undefined') return null;
  const apply = (style: InterfaceStyle) => setInterfaceStyle(style);
  return createPortal(
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-5" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="store-title" tabIndex={-1} onClick={event => event.stopPropagation()} className="style-store-dialog max-h-[calc(100dvh-24px)] w-full max-w-[730px] overflow-y-auto rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-5 text-[var(--terminal-ink)] shadow-[0_30px_90px_rgba(0,0,0,0.4)] outline-none sm:p-7">
        <div className="store-dialog-heading mb-6 flex items-start justify-between gap-4">
          <div><span className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-[var(--terminal-ink-muted)]"><Sparkles size={13} /> T-ANIME / STYLE STORE</span><h2 id="store-title" className="text-2xl font-black tracking-tight sm:text-3xl">Giao diện của bạn<span className="text-[var(--terminal-accent)]">.</span></h2><p className="mt-1.5 text-sm text-[var(--terminal-ink-muted)]">Chọn phong cách yêu thích. Miễn phí và lưu trên thiết bị này.</p></div>
          <button type="button" aria-label="Đóng Store" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--terminal-bg-2)] hover:text-[var(--terminal-accent)] focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]"><X size={19} /></button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="style-store-card overflow-hidden rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)]">
            <div aria-hidden="true" className="relative h-40 overflow-hidden bg-[#e9e9e4] p-5 text-[#111211]"><div className="absolute right-[-18px] top-[-18px] h-32 w-32 rounded-full bg-[#c6f432]" /><div className="relative flex gap-1"><i className="h-2 w-2 rounded-full bg-[#111211]" /><i className="h-2 w-2 rounded-full bg-[#111211]/30" /><i className="h-2 w-2 rounded-full bg-[#111211]/30" /></div><div className="relative mt-5 text-[10px] font-extrabold tracking-[0.2em]">T-ANIME / ORIGINAL</div><div className="relative mt-1 text-2xl font-black tracking-tight">ĐƠN GIẢN.<br />THOẢI MÁI.</div></div>
            <div className="p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-black">Tani mặc định</h3><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Bo tròn, kính mờ và màu tùy chỉnh.</p></div></div><button type="button" aria-pressed={interfaceStyle === 'classic'} onClick={() => apply('classic')} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-panel)] text-sm font-bold hover:opacity-75">{interfaceStyle === 'classic' ? <><Check size={16} /> Đang sử dụng</> : 'Sử dụng'}</button></div>
          </article>
          <article className="style-store-card overflow-hidden rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)]">
            <div aria-hidden="true" className="relative h-40 overflow-hidden bg-[#f7f6f0] p-5 text-[#090909] [background-image:linear-gradient(#1112_1px,transparent_1px),linear-gradient(90deg,#1112_1px,transparent_1px)] [background-size:28px_28px]"><div className="relative inline-block bg-[#111] px-1.5 py-1 text-[9px] font-black tracking-[0.18em] text-white">T-ANIME / 01</div><div className="relative mt-2 text-[29px] font-black leading-[0.86] tracking-[-0.07em]">PIXEL<br />POSTER<span className="text-[#ff7900]">.</span></div><div className="absolute bottom-4 right-5 grid h-11 w-11 rotate-[-10deg] place-items-center border-[3px] border-black bg-[#ff7900] text-black shadow-[4px_4px_0_#111]"><MousePointer2 size={24} fill="white" strokeWidth={2.5} /></div><div className="absolute bottom-4 left-5 bg-[#111] px-1.5 py-1 text-[9px] font-black text-white">BẬT Ý TƯỞNG ▶</div></div>
            <div className="p-4"><h3 className="font-black">Pixel Poster <span className="ml-1 rounded bg-[#ff7900] px-1.5 py-0.5 text-[9px] font-black text-black">MỚI</span></h3><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Lưới pixel, kính mờ và sắc cam nổi bật.</p><button type="button" aria-pressed={interfaceStyle === 'pixel'} onClick={() => apply('pixel')} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] text-sm font-black text-[var(--terminal-accent-contrast)] hover:brightness-95">{interfaceStyle === 'pixel' ? <><Check size={16} /> Đang sử dụng</> : 'Áp dụng miễn phí'}</button></div>
          </article>
          <article className="style-store-card overflow-hidden rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] sm:col-span-2">
            <div aria-hidden="true" className="relative h-44 overflow-hidden bg-[#ffc900] p-5 text-[#111] sm:p-6">
              <div className="absolute -right-4 -top-14 h-56 w-56 rotate-[15deg] rounded-[48px] border-[20px] border-black/10" />
              <div className="relative flex items-center justify-between"><span className="rounded-full border border-black/20 bg-white/25 px-3 py-1 text-[9px] font-black tracking-wider">TANI / KHÁM PHÁ</span><span className="text-xl font-black tracking-[-0.08em]">Tani.</span></div>
              <strong className="relative mt-3 block text-[40px] font-black leading-[0.78] tracking-[-0.08em] sm:text-[48px]">XEM<br />NGAY<span className="text-white">.</span></strong>
              <div className="absolute bottom-4 right-5 rounded-full border border-white/50 bg-white/25 px-5 py-2 text-[10px] font-black shadow-lg backdrop-blur-sm">PHIM HAY ↗</div>
            </div>
            <div className="p-4"><h3 className="font-black">Yellow Spotlight <span className="ml-1 rounded-full bg-[#ffc900] px-2 py-0.5 text-[9px] font-black text-black">MỚI</span></h3><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Vàng rực, chữ đen đậm và các lớp kính trong suốt.</p><button type="button" aria-pressed={interfaceStyle === 'spotlight'} onClick={() => apply('spotlight')} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] text-sm font-black text-[var(--terminal-accent-contrast)] hover:brightness-95">{interfaceStyle === 'spotlight' ? <><Check size={16} /> Đang sử dụng</> : 'Áp dụng miễn phí'}</button></div>
          </article>
          <article className="style-store-card overflow-hidden rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] sm:col-span-2">
            <div aria-hidden="true" className="relative flex h-44 items-center justify-center overflow-hidden bg-[#e8e4ff] p-5">
              <div className="absolute left-6 top-7 text-2xl text-[#8719db]">▣</div><div className="absolute bottom-5 left-8 text-2xl text-[#ee80db]">▤</div>
              <div className="relative w-full max-w-[270px] border-[3px] border-[#272084] bg-[#e0e1e6] p-[3px] shadow-[4px_4px_0_#b575ef]">
                <div className="flex h-6 items-center justify-between bg-gradient-to-r from-[#b820e6] to-[#ed91ee] px-2 font-mono text-[10px] font-bold text-white"><span>▣ TANI : THƯ VIỆN</span><span className="border border-[#242079] bg-[#f4a6ea] px-1 text-[#21196d]">×</span></div>
                <div className="border-b border-[#aaa2ce] px-2 py-1 font-mono text-[9px] text-[#27205d]">Tệp &nbsp; Xem &nbsp; Yêu thích &nbsp; Trợ giúp</div>
                <div className="m-1 flex h-14 items-center justify-around border border-[#8172bb] bg-[#f7f4ff] px-2 font-mono text-[#21196d]"><span className="text-center text-[9px]">▣<br />Phim</span><span className="text-center text-[9px]">▶<br />Danh sách</span><span className="text-center text-[9px]">♥<br />Yêu thích</span></div>
              </div>
            </div>
            <div className="p-4"><h3 className="font-black">Windows XP <span className="ml-1 rounded bg-[#8b27d7] px-2 py-0.5 text-[9px] font-black text-white">MỚI</span></h3><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Cửa sổ pixel cổ điển với sắc tím, hồng và xanh điện.</p><button type="button" aria-pressed={interfaceStyle === 'winxp'} onClick={() => apply('winxp')} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] text-sm font-black text-[var(--terminal-accent-contrast)] hover:brightness-95">{interfaceStyle === 'winxp' ? <><Check size={16} /> Đang sử dụng</> : 'Áp dụng miễn phí'}</button></div>
          </article>
          <article className="style-store-card overflow-hidden rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] sm:col-span-2">
            <div aria-hidden="true" className="relative h-44 overflow-hidden bg-[#f1f0e8] p-5 text-[#092c5c]">
              <div className="flex items-center justify-between font-mono text-[9px] font-bold tracking-wider"><span>TANI / BLUE BYTE</span><span>✦ &nbsp; ✚</span></div>
              <strong className="mt-3 block font-mono text-[29px] font-black leading-[.86] tracking-[-.07em] sm:text-4xl">PHIM HAY.<br />MỖI NGÀY.</strong>
              <span className="mt-3 inline-block border-2 border-[#0a326a] bg-[#0a326a] px-3 py-1 font-mono text-[9px] font-bold text-white">KHÁM PHÁ →</span>
              <div className="absolute bottom-5 right-5 w-28 border-2 border-[#0a326a] bg-[#cee3f3] p-2 shadow-[3px_3px_0_#0a326a]"><div className="border-b border-dotted border-[#4287bd] pb-1 font-mono text-[9px] font-bold">✦ TANI.EXE</div><div className="mt-1 font-mono text-[11px] font-bold">PLAY.<br />ENJOY. ♥</div></div>
            </div>
            <div className="p-4"><h3 className="font-black">Blue Byte <span className="ml-1 rounded bg-[#0a326a] px-2 py-0.5 text-[9px] font-black text-white">MỚI</span></h3><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Xanh navy, nền kem và nét pixel hoài cổ.</p><button type="button" aria-pressed={interfaceStyle === 'bluebyte'} onClick={() => apply('bluebyte')} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] text-sm font-black text-[var(--terminal-accent-contrast)] hover:brightness-95">{interfaceStyle === 'bluebyte' ? <><Check size={16} /> Đang sử dụng</> : 'Áp dụng miễn phí'}</button></div>
          </article>
          <article className="style-store-card overflow-hidden rounded-[18px] border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] sm:col-span-2">
            <div aria-hidden="true" className="neon-grid-preview relative h-48 overflow-hidden bg-[#080908] p-5 text-white sm:p-6">
              <div className="neon-preview-block neon-preview-block-lime" /><div className="neon-preview-block neon-preview-block-purple" /><div className="neon-preview-dots" />
              <div className="relative z-10 flex justify-between font-mono text-[9px] font-bold tracking-[.2em]"><span>TANI / 06</span><span>FORM + FUNCTION</span></div>
              <strong className="relative z-10 mt-7 block font-mono text-[28px] font-black uppercase leading-[.95] tracking-[-.06em] sm:text-[38px]">Phim hay.<br /><span className="text-[#d6ff00]">Không giới hạn.</span></strong>
              <span className="relative z-10 mt-3 inline-block border border-white/60 px-2 py-1 font-mono text-[9px]">DIGITAL / EXPERIENCE ↗</span>
            </div>
            <div className="p-4"><h3 className="font-black">Neon Grid <span className="ml-1 bg-[#d6ff00] px-2 py-0.5 text-[9px] font-black text-black">MỚI</span></h3><p className="mt-1 text-xs text-[var(--terminal-ink-muted)]">Lưới kỹ thuật số, sắc neon và những khối pixel táo bạo.</p><button type="button" aria-pressed={interfaceStyle === 'neongrid'} onClick={() => apply('neongrid')} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[var(--terminal-accent)] text-sm font-black text-[var(--terminal-accent-contrast)] hover:brightness-95">{interfaceStyle === 'neongrid' ? <><Check size={16} /> Đang sử dụng</> : 'Áp dụng miễn phí'}</button></div>
          </article>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[var(--terminal-ink-muted)]">Các giao diện hỗ trợ chế độ sáng và tối; mỗi phong cách có màu nhấn riêng. Bạn có thể quay lại giao diện mặc định bất cứ lúc nào.</p>
      </div>
    </div>, document.body
  );
}
