'use client';

import React from 'react';
import { Moon, Palette, Sun, X } from 'lucide-react';
import { useAppContext } from '@/lib/store';

const ACCENT_PRESETS = ['#c6f432', '#4ade80', '#22d3ee', '#38bdf8', '#a78bfa', '#f472b6', '#facc15', '#fb7185'];

/** Bảng Cài đặt dùng chung: giao diện sáng/tối + đổi màu sắc chủ đạo (toàn web, lưu localStorage) */
export const SettingsPanel = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { theme, toggleTheme, accent, setAccent } = useAppContext();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[2100] bg-black/55 backdrop-blur-sm" onClick={onClose}>
      <div
        className="absolute left-1/2 top-1/2 w-[min(520px,calc(100vw-28px))] -translate-x-1/2 -translate-y-1/2 rounded-[22px] border border-white/10 bg-[#111211] p-6 shadow-[0_40px_110px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="text-[17px] font-black text-white flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-[4px] bg-[var(--terminal-accent)] inline-block"></span>
            Cài đặt
          </div>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="h-9 w-9 rounded-full border border-white/10 bg-white/5 text-white/80 grid place-items-center hover:text-[var(--terminal-accent)] transition"
          >
            <X size={17} />
          </button>
        </div>

        <div className="mb-6">
          <div className="text-[11px] font-black tracking-[0.18em] uppercase text-white/45 mb-3">Giao diện</div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.06] px-5 py-3 text-[13px] font-bold text-white hover:border-[var(--terminal-accent)] transition"
          >
            {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
            {theme === 'dark' ? 'Đang bật giao diện tối' : 'Đang bật giao diện sáng'}
            <span className="ml-1 text-[11px] font-black text-[var(--terminal-accent)] uppercase tracking-wider">Đổi</span>
          </button>
        </div>

        <div>
          <div className="text-[11px] font-black tracking-[0.18em] uppercase text-white/45 mb-3 flex items-center gap-2">
            <Palette size={14} /> Màu sắc chủ đạo
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {ACCENT_PRESETS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Đổi màu ${hex}`}
                title={hex}
                onClick={() => setAccent(hex)}
                className={`h-9 w-9 rounded-full border-2 transition hover:scale-110 ${
                  accent.toLowerCase() === hex.toLowerCase() ? 'border-white scale-110' : 'border-white/20'
                }`}
                style={{ background: hex }}
              />
            ))}
            <label className="relative h-9 w-9 rounded-full border-2 border-dashed border-white/30 grid place-items-center cursor-pointer hover:border-[var(--terminal-accent)] transition overflow-hidden">
              <Palette size={15} className="text-white/70 pointer-events-none" />
              <input
                type="color"
                aria-label="Chọn màu tùy ý"
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
            <span className="ml-1 text-[11px] font-mono font-bold text-white/55 uppercase">{accent}</span>
          </div>
          <p className="text-[11px] font-semibold text-white/40 mt-3">
            Màu chủ đạo áp dụng cho toàn bộ web và được lưu ngay trên máy bạn.
          </p>
        </div>
      </div>
    </div>
  );
};
