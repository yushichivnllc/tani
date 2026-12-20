'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Clock,
  Download,
  Film,
  Heart,
  Music2,
  Palette,
  Settings,
  Sun,
  Moon,
  User,
  X,
} from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { loadBookFavs } from '@/lib/novel';
import { loadFavs } from '@/lib/kara';

const ACCENT_PRESETS = ['#c6f432', '#4ade80', '#22d3ee', '#38bdf8', '#a78bfa', '#f472b6', '#facc15', '#fb7185'];

function fmtDuration(total: number): string {
  const s = Math.max(0, Math.floor(total));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} giờ ${m} phút`;
  if (m > 0) return `${m} phút ${sec} giây`;
  return `${sec} giây`;
}

const menuItemCls =
  'flex w-full items-center gap-3 rounded-[12px] px-3.5 py-3 text-[13px] font-bold text-white/85 transition hover:bg-white/10 hover:text-[var(--terminal-accent)]';

/** Sub-menu avatar trên thanh trên khu Novel: Recap / Yêu thích / Cài đặt */
export const AvatarMenu = () => {
  const { userProfile, toggleTheme, theme, accent, setAccent, usageSeconds, favorites, history, downloads, openSidePanel } =
    useAppContext();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<'recap' | 'settings' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        aria-label="Menu tài khoản"
        title="Menu tài khoản"
        onClick={() => setOpen((v) => !v)}
        className={`flex h-11 w-11 items-center justify-center rounded-full shadow-[0_12px_32px_rgba(0,0,0,0.28)] transition hover:-translate-y-0.5 ${
          open
            ? 'bg-[var(--terminal-accent)] text-[#111211]'
            : 'bg-[#111211] text-white hover:bg-[var(--terminal-accent)] hover:text-[#111211]'
        }`}
      >
        {userProfile?.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={userProfile.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <User size={19} />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] w-[236px] rounded-[18px] border border-white/10 bg-[#111211] p-2 shadow-[0_28px_70px_rgba(0,0,0,0.5)] z-[2200]">
          <div className="flex items-center gap-2.5 px-2.5 pt-2 pb-3 border-b border-white/10 mb-1.5">
            <div className="h-9 w-9 rounded-full bg-white/10 grid place-items-center text-white/80 overflow-hidden">
              {userProfile?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userProfile.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <User size={16} />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[12.5px] font-extrabold text-white truncate">{userProfile?.name || 'GUEST USER'}</div>
              <div className="text-[10px] font-bold tracking-[0.14em] text-white/45 uppercase">Tài khoản</div>
            </div>
          </div>
          <button
            type="button"
            className={menuItemCls}
            onClick={() => {
              setOpen(false);
              setPanel('recap');
            }}
          >
            <BarChart3 size={17} /> Recap
          </button>
          <button
            type="button"
            className={menuItemCls}
            onClick={() => {
              setOpen(false);
              openSidePanel('fav');
            }}
          >
            <Heart size={17} /> Yêu thích
          </button>
          <button
            type="button"
            className={menuItemCls}
            onClick={() => {
              setOpen(false);
              setPanel('settings');
            }}
          >
            <Settings size={17} /> Cài đặt
          </button>
        </div>
      )}

      {/* Recap — thống kê sử dụng toàn web */}
      {panel === 'recap' && (
        <div className="fixed inset-0 z-[2100] bg-black/55 backdrop-blur-sm" onClick={() => setPanel(null)}>
          <div
            className="absolute left-1/2 top-1/2 w-[min(520px,calc(100vw-28px))] -translate-x-1/2 -translate-y-1/2 rounded-[22px] border border-white/10 bg-[#111211] p-6 shadow-[0_40px_110px_rgba(0,0,0,0.6)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="text-[17px] font-black text-white flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-[4px] bg-[var(--terminal-accent)] inline-block"></span>
                Recap
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setPanel(null)}
                className="h-9 w-9 rounded-full border border-white/10 bg-white/5 text-white/80 grid place-items-center hover:text-[var(--terminal-accent)] transition"
              >
                <X size={17} />
              </button>
            </div>
            <p className="text-[12px] font-bold text-white/50 mb-5">Thống kê toàn bộ thời gian bạn đã dùng web.</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: <Clock size={18} />, value: fmtDuration(usageSeconds), label: 'Thời gian dùng web' },
                { icon: <Film size={18} />, value: history.length.toLocaleString('vi-VN'), label: 'Phim trong lịch sử' },
                { icon: <Heart size={18} />, value: favorites.length.toLocaleString('vi-VN'), label: 'Phim yêu thích' },
                { icon: <BookOpen size={18} />, value: loadBookFavs().length.toLocaleString('vi-VN'), label: 'Sách yêu thích' },
                { icon: <Music2 size={18} />, value: loadFavs().length.toLocaleString('vi-VN'), label: 'Bài hát yêu thích' },
                { icon: <Download size={18} />, value: downloads.length.toLocaleString('vi-VN'), label: 'Lượt tải về' },
              ].map((s) => (
                <div key={s.label} className="rounded-[16px] border border-white/10 bg-white/[0.06] px-4 py-3.5">
                  <div className="flex items-center gap-2 text-[var(--terminal-accent)] mb-1.5">{s.icon}</div>
                  <div className="text-[19px] font-black text-white leading-tight">{s.value}</div>
                  <div className="text-[11px] font-bold text-white/50 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cài đặt — đổi màu sắc chủ đạo + giao diện */}
      {panel === 'settings' && (
        <div className="fixed inset-0 z-[2100] bg-black/55 backdrop-blur-sm" onClick={() => setPanel(null)}>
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
                onClick={() => setPanel(null)}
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
      )}
    </div>
  );
};
