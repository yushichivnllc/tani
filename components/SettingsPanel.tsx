'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Eye, MonitorPlay, Moon, Palette, Sun, X } from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { VIDEO_FILTER_DEFAULTS, VIDEO_FILTER_LIMITS, type VideoFilters } from '@/lib/video-settings';

const ACCENT_PRESETS = ['#003b79', '#c6f432', '#ff7900', '#ffca05', '#4ade80', '#22d3ee', '#38bdf8', '#a78bfa', '#f472b6', '#facc15', '#fb7185'];

export const SettingsPanel = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { theme, toggleTheme, accent, setAccent, menuSize, setMenuSize, videoFilters, setVideoFilters, reduceMotion, setReduceMotion, reduceTransparency, setReduceTransparency } = useAppContext();
  const [category, setCategory] = useState<'appearance' | 'video' | 'accessibility'>('appearance');
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return; }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]')).filter(control => control.getClientRects().length > 0);
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        className="settings-dialog w-full max-w-[480px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[24px] border border-[var(--terminal-border)] bg-[var(--terminal-panel)] p-5 text-[var(--terminal-ink)] shadow-[0_30px_90px_rgba(0,0,0,0.4)] outline-none sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-dialog-heading mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="settings-title" className="text-lg font-black">Cài đặt</h2>
            <p className="mt-1 text-sm text-[var(--terminal-ink-muted)]">Tùy chỉnh trải nghiệm trên thiết bị này.</p>
          </div>
          <button type="button" aria-label="Đóng cài đặt" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--terminal-bg-2)] hover:text-[var(--terminal-accent)] focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]"><X size={18} /></button>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Danh mục cài đặt">
          {([['appearance', 'Giao diện', Palette], ['video', 'Video', MonitorPlay], ['accessibility', 'Trợ năng', Eye]] as const).map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)] ${category === id ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)]' : 'border-[var(--terminal-border)] bg-[var(--terminal-bg-2)]'}`}><Icon size={16} />{label}</button>)}
        </div>
        <div hidden={category !== 'appearance'}>
        <section aria-labelledby="theme-heading" className="mb-6">
          <h3 id="theme-heading" className="mb-3 text-sm font-bold">Giao diện</h3>
          <div className="grid grid-cols-2 gap-2">
            {([['light', 'Sáng', Sun], ['dark', 'Tối', Moon]] as const).map(([value, label, Icon]) => (
              <button key={value} type="button" aria-pressed={theme === value} onClick={() => { if (theme !== value) toggleTheme(); }} className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border px-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)] ${theme === value ? 'border-[var(--terminal-accent)] bg-[var(--terminal-green-tint)]' : 'border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] hover:border-[var(--terminal-accent)]'}`}>
                <Icon size={17} /> {label} {theme === value && <Check size={15} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="menu-size-heading" className="mb-6">
          <h3 id="menu-size-heading" className="mb-1 text-sm font-bold">Kích thước thanh menu</h3>
          <p className="mb-3 text-xs text-[var(--terminal-ink-muted)]">Điều chỉnh thanh tìm kiếm phía trên và thanh điều hướng phía dưới.</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="menu-size-heading">
            {([['small', 'Nhỏ'], ['medium', 'Vừa'], ['large', 'Lớn']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={menuSize === value} onClick={() => setMenuSize(value)} className={`min-h-11 rounded-xl border px-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)] ${menuSize === value ? 'border-[var(--terminal-accent)] bg-[var(--terminal-green-tint)]' : 'border-[var(--terminal-border)] bg-[var(--terminal-bg-2)]'}`}>{label}{menuSize === value && <Check size={14} className="ml-1 inline" aria-hidden="true" />}</button>)}
          </div>
        </section>
        <section aria-labelledby="accent-heading">
          <h3 id="accent-heading" className="mb-1 flex items-center gap-2 text-sm font-bold"><Palette size={16} /> Màu chủ đạo</h3>
          <p className="mb-4 text-xs leading-relaxed text-[var(--terminal-ink-muted)]">Màu được lưu riêng cho giao diện đang chọn.</p>
          <div className="flex flex-wrap items-center gap-3">
            {ACCENT_PRESETS.map((hex) => (
              <button key={hex} type="button" aria-label={`Màu ${hex}`} aria-pressed={accent.toLowerCase() === hex} title={hex} onClick={() => setAccent(hex)} className="grid h-10 w-10 place-items-center rounded-full border border-black/15 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--terminal-accent)]" style={{ background: hex }}>
                {accent.toLowerCase() === hex && <Check size={18} className={hex === '#003b79' ? 'text-white' : 'text-[#111211]'} strokeWidth={3} />}
              </button>
            ))}
            <label className="relative grid h-10 w-10 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-[var(--terminal-ink-muted)] text-[var(--terminal-ink)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--terminal-accent)]" title="Chọn màu tùy ý">
              <Palette size={17} aria-hidden="true" />
              <input type="color" aria-label="Chọn màu tùy ý" value={accent} onChange={(e) => setAccent(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
            <span className="text-xs font-semibold uppercase text-[var(--terminal-ink-muted)]">{accent}</span>
          </div>
        </section>
        </div>
        <div hidden={category !== 'video'}>
          <div className="mb-5"><h3 className="text-base font-black">Điều chỉnh hình ảnh</h3><p className="mt-1 text-xs leading-relaxed text-[var(--terminal-ink-muted)]">Áp dụng cho trình phát phim trên trang này và lưu trên thiết bị. Với video nhúng, bộ lọc ảnh hưởng cả giao diện của trình phát; toàn màn hình riêng hoặc hình trong hình có thể không hỗ trợ.</p></div>
          <div className="space-y-5">
            {([['brightness', 'Độ sáng'], ['contrast', 'Tương phản'], ['saturation', 'Bão hòa'], ['warmth', 'Tông ấm (sepia)']] as [keyof VideoFilters, string][]).map(([key, label]) => <div key={key}><div className="mb-2 flex justify-between gap-3 text-sm font-bold"><label htmlFor={`video-filter-${key}`}>{label}</label><output htmlFor={`video-filter-${key}`} className="tabular-nums text-[var(--terminal-ink-muted)]">{videoFilters[key]}%</output></div><input id={`video-filter-${key}`} type="range" min={VIDEO_FILTER_LIMITS[key].min} max={VIDEO_FILTER_LIMITS[key].max} step="1" value={videoFilters[key]} onChange={event => setVideoFilters({ ...videoFilters, [key]: Number(event.target.value) })} className="h-6 w-full cursor-pointer accent-[var(--terminal-accent)]" /></div>)}
          </div>
          <button type="button" onClick={() => setVideoFilters({ ...VIDEO_FILTER_DEFAULTS })} className="mt-6 min-h-11 w-full rounded-full border border-[var(--terminal-border-strong)] bg-[var(--terminal-bg-2)] px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-[var(--terminal-accent)]">Đặt lại hình ảnh mặc định</button>
        </div>
        <div hidden={category !== 'accessibility'}>
          <h3 className="text-base font-black">Trợ năng</h3><p className="mb-4 mt-1 text-xs leading-relaxed text-[var(--terminal-ink-muted)]">Các tùy chọn này bổ sung cho cài đặt trợ năng của thiết bị.</p>
          <div className="space-y-3">
            {([['Giảm chuyển động', 'Giảm hoạt ảnh và hiệu ứng chuyển cảnh trên trang.', reduceMotion, setReduceMotion], ['Giảm độ trong suốt', 'Dùng nền đặc thay cho hiệu ứng kính mờ.', reduceTransparency, setReduceTransparency]] as const).map(([title, description, value, setValue]) => <label key={title} className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[var(--terminal-border)] bg-[var(--terminal-bg-2)] p-4"><span><span className="block text-sm font-bold">{title}</span><span className="mt-1 block text-xs leading-relaxed text-[var(--terminal-ink-muted)]">{description}</span></span><input type="checkbox" checked={value} onChange={event => setValue(event.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--terminal-accent)]" /></label>)}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[var(--terminal-ink-muted)]">Tốc độ, chất lượng và phụ đề phụ thuộc vào nguồn phát; hãy chỉnh trong trình phát khi có hỗ trợ.</p>
        </div>
      </div>
    </div>, document.body
  );
};
