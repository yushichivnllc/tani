'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Clock,
  Download,
  Database,
  Film,
  Heart,
  Music2,
  Store,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useAppContext } from '@/lib/store';
import { StyleStore } from '@/components/StyleStore';
import { SettingsPanel } from '@/components/SettingsPanel';
import { loadBookFavs } from '@/lib/novel';
import { loadFavs } from '@/lib/kara';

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
  'avatar-menu-item flex w-full items-center gap-3 rounded-[12px] px-3.5 py-3 text-[13px] font-bold text-white/85 transition hover:bg-white/10 hover:text-[var(--terminal-accent)]';

/** Menu tài khoản trên thanh điều hướng. */
export const AvatarMenu = () => {
  const { userProfile, usageSeconds, favorites, history, downloads, openSidePanel, setIsScanModalOpen } =
    useAppContext();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<'recap' | 'settings' | 'store' | null>(null);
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
        className={`avatar-menu-trigger flex h-10 w-10 items-center justify-center rounded-full shadow-[0_12px_32px_rgba(0,0,0,0.28)] transition hover:-translate-y-0.5 ${
          open
            ? 'bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)]'
            : 'bg-[#111211] text-white hover:bg-[var(--terminal-accent)] hover:text-[var(--terminal-accent-contrast)]'
        }`}
      >
        {userProfile?.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={userProfile.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <User size={19} />
        )}
      </button>

      {open && (
        <div className="avatar-menu-popup absolute right-0 top-[calc(100%+10px)] w-[236px] rounded-[18px] border border-white/10 bg-[#111211] p-2 shadow-[0_28px_70px_rgba(0,0,0,0.5)] z-[2200]">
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
          <button type="button" className={menuItemCls} onClick={() => { setOpen(false); openSidePanel('download'); }}>
            <Download size={17} /> Đã tải xuống {downloads.length > 0 && <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">{downloads.length}</span>}
          </button>
          <button
            type="button"
            className={menuItemCls}
            onClick={() => {
              setOpen(false);
              setIsScanModalOpen(true);
            }}
          >
            <Database size={17} /> Quét dữ liệu
          </button>
          <button type="button" className={menuItemCls} onClick={() => { setOpen(false); setPanel('store'); }}>
            <Store size={17} /> Store giao diện <span className="ml-auto rounded-full bg-[var(--terminal-accent)] px-2 py-0.5 text-[9px] font-black text-[var(--terminal-accent-contrast)]">MỚI</span>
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

      <StyleStore open={panel === 'store'} onClose={() => setPanel(null)} />
      <SettingsPanel open={panel === 'settings'} onClose={() => setPanel(null)} />
    </div>
  );
};
