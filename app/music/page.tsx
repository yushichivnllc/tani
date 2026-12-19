'use client';

import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  ListMusic,
  Loader2,
  Music,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileNav } from '@/components/MobileNav';
import { SidePanel } from '@/components/SidePanel';
import { WatchPartyPanel } from '@/components/WatchPartyPanel';
import { OnboardingModal } from '@/components/OnboardingModal';
import { ScanModal } from '@/components/ScanModal';
import { NotificationModal } from '@/components/NotificationModal';
import {
  FavSong,
  Kara,
  fetchRandomKaras,
  karaDuration,
  karaPage,
  karaPoster,
  karaSeries,
  karaSinger,
  karaTitle,
  karaType,
  karaVideo,
  loadFavs,
  saveFavs,
  toFav,
} from '@/lib/kara';

/* ------------------------------------------------------------------ */
/* Media with CORP-safe fallback: cors mode first (server sends ACAO:*), */
/* then a plain no-cors retry, then a styled placeholder.               */
/* ------------------------------------------------------------------ */

function PosterLayer({ src, alt }: { src: string; alt: string }) {
  const [mode, setMode] = useState<'cors' | 'plain' | 'dead'>('cors');
  if (mode === 'dead') {
    return (
      <div className="absolute inset-0 bg-[radial-gradient(120%_110%_at_50%_0%,#232320_0%,#0c0c0b_72%)]">
        <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_18%_18%,#c6f432_0,transparent_44%),radial-gradient(circle_at_84%_78%,#3a3a32_0,transparent_48%)]" />
        <div className="absolute inset-0 flex items-center justify-center">
          <Music size={44} className="text-white/12" />
        </div>
      </div>
    );
  }
  return (
    <img
      key={mode}
      src={src}
      alt={alt}
      crossOrigin={mode === 'cors' ? 'anonymous' : undefined}
      onError={() => setMode(mode === 'cors' ? 'plain' : 'dead')}
      className="absolute inset-0 h-full w-full object-cover"
      draggable={false}
    />
  );
}

function KaraVideo({
  kara,
  active,
  muted,
  onToggleMute,
}: {
  kara: Kara;
  active: boolean;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const src = karaVideo(kara);
  const poster = karaPoster(kara);
  const vidRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<'cors' | 'plain' | 'dead'>('cors');
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    const v = vidRef.current;
    if (!v) return;
    if (active && !failed) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
  }, [active, failed, mode]);

  /* React chỉ set thuộc tính muted lúc mount, không cập nhật khi prop đổi —
     phải đồng bộ thủ công qua ref, không thì bấm loa không bao giờ có tiếng. */
  useEffect(() => {
    const v = vidRef.current;
    if (v) v.muted = muted;
  }, [muted, mode]);

  const togglePlay = () => {
    const v = vidRef.current;
    if (!v || failed) return;
    if (v.paused) {
      // bấm phát là thao tác rõ ràng của người dùng → bật tiếng luôn
      if (muted) onToggleMute();
      v.muted = false;
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
  };

  return (
    <>
      <PosterLayer src={poster} alt={karaTitle(kara)} />
      {src && !failed && mode !== 'dead' && (
        <video
          key={mode}
          ref={vidRef}
          src={src}
          crossOrigin={mode === 'cors' ? 'anonymous' : undefined}
          muted={muted}
          loop
          playsInline
          preload={active ? 'metadata' : 'none'}
          onClick={togglePlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            if (mode === 'cors') setMode('plain');
            else {
              setMode('dead');
              setFailed(true);
            }
          }}
          className="absolute inset-0 h-full w-full cursor-pointer object-cover"
        />
      )}
      {/* center play affordance */}
      {src && !failed && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Tạm dừng' : 'Phát'}
          className={`absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#c6f432]/40 bg-[#c6f432] text-[#111211] shadow-[0_18px_50px_rgba(198,244,50,0.22)] transition-all duration-200 hover:scale-105 ${
            playing ? 'opacity-0 hover:opacity-100' : 'opacity-100'
          }`}
        >
          {playing ? (
            <Pause size={24} fill="currentColor" />
          ) : (
            <Play size={24} fill="currentColor" className="ml-1" />
          )}
        </button>
      )}
      {failed && (
        <div className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded-full border border-white/12 bg-black/45 px-3.5 py-2 text-[11px] text-white/70 backdrop-blur">
          <VideoOff size={13} /> Video không phát được
        </div>
      )}
      {/* âm thanh: gợi ý "bật tiếng" + nút loa to rõ */}
      {src && !failed && muted && active && (
        <button
          type="button"
          onClick={onToggleMute}
          className="absolute right-[68px] top-4 z-10 flex h-10 items-center gap-2 rounded-full border border-white/12 bg-black/45 px-3.5 text-[11px] font-medium text-white/85 backdrop-blur transition-colors hover:bg-black/70"
        >
          <VolumeX size={14} /> Bật tiếng
        </button>
      )}
      {src && !failed && (
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
          title={muted ? 'Bật tiếng' : 'Tắt tiếng'}
          className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-black/45 text-white/85 backdrop-blur transition-colors hover:bg-black/70"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

function Chip({ children, lime = false }: { children: React.ReactNode; lime?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium ${
        lime
          ? 'bg-[#c6f432] text-[#111211]'
          : 'border border-white/12 bg-white/8 text-white/75'
      }`}
    >
      {children}
    </span>
  );
}

function Slide({
  kara,
  active,
  muted,
  onToggleMute,
  fav,
  onToggleFav,
  copied,
  onCopy,
  index,
  total,
}: {
  kara: Kara;
  active: boolean;
  muted: boolean;
  onToggleMute: () => void;
  fav: boolean;
  onToggleFav: () => void;
  copied: boolean;
  onCopy: () => void;
  index: number;
  total: number;
}) {
  const title = karaTitle(kara);
  const series = karaSeries(kara);
  const type = karaType(kara);
  const singer = karaSinger(kara);

  return (
    <div className="h-full w-full shrink-0 snap-start">
      {/* thẻ bài hát: video full kích thước, thanh thông tin phủ dưới cùng */}
      <div className="relative h-full w-full overflow-hidden rounded-t-[36px] bg-black">
        <KaraVideo kara={kara} active={active} muted={muted} onToggleMute={onToggleMute} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/65 via-black/20 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          {/* top-left identity */}
          <div className="absolute left-5 top-5 z-10 flex items-center gap-2">
            <span className="flex h-9 items-center gap-2 rounded-full border border-white/12 bg-black/45 px-3.5 text-[11px] font-semibold text-white/85 backdrop-blur">
              <Music size={13} className="text-[#c6f432]" />
              kara.moe
            </span>
            <span className="rounded-full border border-white/12 bg-black/45 px-3 py-2 text-[11px] text-white/60 backdrop-blur">
              Bài {index + 1}/{total}
            </span>
          </div>

        {/* thanh thông tin vuông phủ dưới cùng */}
        <div className="absolute inset-x-0 bottom-0 z-10 border-t border-white/10 bg-[rgba(10,10,10,0.62)] px-5 py-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-white">
                {title}
              </h3>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12px] text-white/55">
                {series && <span className="text-white/80">{series}</span>}
                {series && type && <span>·</span>}
                {type && <span>{type}</span>}
                {kara.year ? (
                  <>
                    <span>·</span>
                    <span>{kara.year}</span>
                  </>
                ) : null}
                <span>·</span>
                <span>{karaDuration(kara.duration)}</span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onCopy}
                aria-label="Sao chép tên bài hát"
                title="Sao chép tên bài hát"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/85 transition-colors hover:bg-white/18"
              >
                {copied ? <Check size={17} className="text-[#c6f432]" /> : <Copy size={17} />}
              </button>
              <button
                type="button"
                onClick={onToggleFav}
                aria-label={fav ? 'Bỏ yêu thích' : 'Yêu thích và lưu bài này'}
                title={fav ? 'Bỏ yêu thích' : 'Yêu thích và lưu bài này'}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 ${
                  fav
                    ? 'scale-105 bg-[#c6f432] text-[#111211] shadow-[0_12px_34px_rgba(198,244,50,0.28)]'
                    : 'border border-white/12 bg-white/8 text-white/85 hover:bg-white/18'
                }`}
              >
                <Heart size={18} fill={fav ? 'currentColor' : 'none'} />
              </button>
              <a
                href={karaPage(kara)}
                target="_blank"
                rel="noreferrer"
                aria-label="Mở trên kara.moe"
                title="Mở trên kara.moe"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/85 transition-colors hover:bg-white/18"
              >
                <ExternalLink size={17} />
              </a>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {singer && <Chip>{singer}</Chip>}
            <Chip lime>karaoke có lời</Chip>
            {kara.langs?.[0]?.short && <Chip>{kara.langs[0].short}</Chip>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function FavPanel({
  favs,
  onClose,
  onRemove,
  onCopy,
  copiedKid,
}: {
  favs: FavSong[];
  onClose: () => void;
  onRemove: (kid: string) => void;
  onCopy: (title: string) => void;
  copiedKid: string | null;
}) {
  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-white/10 bg-[#111211] animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-5">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
              <ListMusic size={13} /> Đã lưu
            </p>
            <h2 className="mt-1 text-[19px] font-semibold tracking-[-0.02em]">
              Bài hát yêu thích
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/6 text-white/70 transition-colors hover:bg-white/14"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {favs.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/5">
                <Heart size={22} className="text-white/35" />
              </div>
              <p className="text-sm font-medium text-white/80">Chưa lưu bài nào</p>
              <p className="text-[12px] leading-relaxed text-white/50">
                Bấm nút ❤ trên bài hát để lưu lại vào danh sách yêu thích của bạn.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {favs.map((f) => (
                <li
                  key={f.kid}
                  className="rounded-[18px] border border-white/8 bg-white/5 p-4 transition-colors hover:bg-white/8"
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-white">
                        {f.title}
                      </p>
                      <p className="mt-1 text-[11px] text-white/50">
                        {[f.series, f.type, f.year, karaDuration(f.duration)]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(f.kid)}
                      aria-label="Xóa khỏi danh sách"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/50 transition-colors hover:border-[#ff4d4f]/50 hover:text-[#ff4d4f]"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCopy(f.title)}
                      className="flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/14"
                    >
                      {copiedKid === f.kid ? (
                        <Check size={13} className="text-[#c6f432]" />
                      ) : (
                        <Copy size={13} />
                      )}
                      Sao chép
                    </button>
                    <a
                      href={`https://kara.moe/kara/${f.kid}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/14"
                    >
                      <ExternalLink size={13} /> Kara.moe
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */

function MusicFeed() {
  const [items, setItems] = useState<Kara[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [idx, setIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [favs, setFavs] = useState<FavSong[]>([]);
  const [showFavs, setShowFavs] = useState(false);
  const [copiedKid, setCopiedKid] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const scrollerRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* favorites persist */
  useEffect(() => {
    setFavs(loadFavs());
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1800);
  }, []);

  const load = useCallback(async (reset: boolean) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const batch = await fetchRandomKaras(10);
      setItems((prev) => {
        const base = reset ? [] : prev;
        const seen = new Set(base.map((k) => k.kid));
        return [...base, ...batch.filter((k) => !seen.has(k.kid))];
      });
      if (reset) {
        setIdx(0);
        scrollerRef.current?.scrollTo({ top: 0 });
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      busyRef.current = false;
    }
  }, []);

  useEffect(() => {
    load(true);
  }, [load]);

  /* scroll tracking (TikTok pattern) */
  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const h = el.clientHeight || 1;
    const i = Math.round(el.scrollTop / h);
    if (i !== idx) setIdx(Math.min(Math.max(i, 0), items.length - 1));
    const best = el.scrollTop / h + 2;
    if (best >= items.length - 1 && items.length > 0 && !loading && !busyRef.current) {
      load(false);
    }
  }, [idx, items.length, loading, load]);

  /* keyboard: ↑ ↓ navigate, ESC close (skip when typing) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setShowFavs(false);
        return;
      }
      const sc = scrollerRef.current;
      if (!sc || items.length === 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
        const clamped = Math.min(Math.max(next, 0), items.length - 1);
        sc.scrollTo({ top: clamped * sc.clientHeight, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, items.length]);

  /* actions */
  const favIds = React.useMemo(() => new Set(favs.map((f) => f.kid)), [favs]);

  const toggleFav = (k: Kara) => {
    setFavs((prev) => {
      const exists = prev.some((f) => f.kid === k.kid);
      const next = exists ? prev.filter((f) => f.kid !== k.kid) : [toFav(k), ...prev];
      saveFavs(next);
      flash(exists ? 'Đã bỏ khỏi danh sách yêu thích' : 'Đã lưu bài hát yêu thích ❤');
      return next;
    });
  };

  const copyTitle = (title: string, kid?: string) => {
    const done = () => {
      setCopiedKid(kid ?? '__slide__');
      flash('Đã sao chép tên bài hát');
      setTimeout(() => setCopiedKid(null), 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(title).then(done).catch(done);
    } else {
      done();
    }
  };

  const removeFav = (kid: string) => {
    setFavs((prev) => {
      const next = prev.filter((f) => f.kid !== kid);
      saveFavs(next);
      return next;
    });
    flash('Đã xóa khỏi danh sách');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    flash(next ? 'Đã tắt tiếng' : 'Đã bật tiếng');
  };

  return (
    <>
      {/* đầu trang */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
            Karaoke · Kara.moe
          </p>
          <h1 className="mt-2 text-[clamp(1.65rem,2.6vw,2.25rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Nhạc karaoke ngẫu nhiên
          </h1>
          <p className="mt-2 max-w-[54ch] text-[13.5px] leading-relaxed text-[var(--terminal-muted)]">
            Lướt dọc như TikTok — cuộn hoặc dùng phím ↑ ↓ để đổi bài. Bấm nút phát hoặc
            biểu tượng loa để nghe tiếng, bấm biểu tượng để sao chép tên bài, bấm ❤ để lưu
            bài hát yêu thích.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFavs(true)}
            className="flex h-11 items-center gap-2 rounded-full border border-[var(--terminal-border)] bg-[var(--terminal-panel)] px-4 text-[13px] font-semibold transition-colors hover:bg-[var(--terminal-green)] hover:text-[#111211]"
          >
            <Heart size={15} /> Bài đã lưu
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#c6f432] px-1.5 text-[11px] font-bold text-[#111211]">
              {favs.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => load(true)}
            className="flex h-11 items-center gap-2 rounded-full bg-[#c6f432] pl-5 pr-2 text-[13px] font-semibold text-[#111211] transition-transform hover:scale-[1.02]"
          >
            Bài mới ngẫu nhiên
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111211] text-white">
              <Shuffle size={15} />
            </span>
          </button>
        </div>
      </div>

      {/* feed dọc */}
      <div className="relative h-[calc(100vh-320px)] min-h-[520px] max-h-[920px] overflow-hidden rounded-[28px] border border-black/25 bg-[#0b0b0b] shadow-[0_28px_80px_rgba(10,10,9,0.16)]">
        {error && items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/5">
              <Music size={26} className="text-white/35" />
            </div>
            <p className="text-[15px] font-semibold text-white/85">
              Chưa tải được bài hát từ Kara.moe
            </p>
            <p className="max-w-[38ch] text-[12.5px] leading-relaxed text-white/50">
              Kết nối tới kara.moe gặp sự cố. Kiểm tra mạng rồi thử lại nhé.
            </p>
            <button
              type="button"
              onClick={() => load(true)}
              className="flex h-11 items-center gap-2 rounded-full bg-[#c6f432] px-5 text-[13px] font-semibold text-[#111211]"
            >
              <RefreshCw size={15} /> Thử lại
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3.5">
            <Loader2 size={30} className="animate-spin text-[#c6f432]" />
            <p className="text-[13px] text-white/60">Đang chọn bài hát ngẫu nhiên…</p>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="h-full w-full snap-y snap-mandatory overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((k, i) => (
              <Slide
                key={k.kid}
                kara={k}
                index={i}
                total={items.length}
                active={i === idx}
                muted={muted}
                onToggleMute={toggleMute}
                fav={favIds.has(k.kid)}
                onToggleFav={() => toggleFav(k)}
                copied={copiedKid === k.kid || (copiedKid === '__slide__' && i === idx)}
                onCopy={() => copyTitle(karaTitle(k), k.kid)}
              />
            ))}
            {loading && (
              <div className="flex h-full w-full items-center justify-center">
                <Loader2 size={26} className="animate-spin text-[#c6f432]" />
              </div>
            )}
          </div>
        )}

        {/* toast */}
        {toast && (
          <div className="absolute left-1/2 top-5 z-20 -translate-x-1/2 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-2 rounded-full border border-[#c6f432]/35 bg-[#c6f432] px-4 py-2.5 text-[12px] font-semibold text-[#111211] shadow-[0_18px_50px_rgba(198,244,50,0.22)]">
              <Check size={14} /> {toast}
            </div>
          </div>
        )}
      </div>

      {/* danh sách đã lưu */}
      {showFavs && (
        <FavPanel
          favs={favs}
          copiedKid={copiedKid}
          onClose={() => setShowFavs(false)}
          onRemove={removeFav}
          onCopy={(t) => copyTitle(t)}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

const MusicShell = () => {
  return (
    <div className="min-h-screen w-full flex opacity-100 transition-opacity duration-500 bg-[var(--terminal-bg-2)] text-[var(--terminal-ink)] font-sans">
      <Sidebar />
      <main className="ml-[100px] max-lg:ml-0 flex-1 flex flex-col min-h-screen relative w-[calc(100%-100px)] max-lg:w-full max-lg:pb-[90px]">
        <Header />
        <div className="pt-[100px] px-10 pb-[60px] max-w-[1600px] mx-auto flex flex-col gap-8 w-full max-md:pt-[86px] max-md:px-4 max-md:pb-[80px] max-md:gap-6">
          <MusicFeed />
        </div>
      </main>
      <MobileNav />
      <SidePanel />
      <WatchPartyPanel />
      <OnboardingModal />
      <ScanModal />
      <NotificationModal />
    </div>
  );
};

export default function MusicPage() {
  return (
    <Suspense
      fallback={<div className="min-h-screen w-full bg-[var(--terminal-bg)]"></div>}
    >
      <MusicShell />
    </Suspense>
  );
}
