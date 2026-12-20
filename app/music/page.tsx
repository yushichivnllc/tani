'use client';

import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  House,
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
import Link from 'next/link';
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  FavSong,
  Kara,
  fetchRandomKaras,
  karaDuration,
  karaPage,
  karaPoster,
  karaRawVideo,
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
/* Media tải theo chuỗi dự phòng: thử kiểu thường (no-cors) trước —     */
/* tương thích nhất với reverse proxy của kara.moe — rồi mới thử cors-   */
/* mode, và cuối cùng là video gốc chưa đính phụ đề.                    */
/* ------------------------------------------------------------------ */

function PosterLayer({
  src,
  alt,
  blur = false,
}: {
  src: string;
  alt: string;
  blur?: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const attempts = [false, true]; // false = no-cors thường, true = cors-mode
  if (!src || attempt >= attempts.length) {
    return blur ? (
      <div className="absolute inset-0 bg-[#101010]" />
    ) : (
      <div className="absolute inset-0 bg-[radial-gradient(120%_110%_at_50%_0%,#232320_0%,#0c0c0b_72%)]">
        <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_18%_18%,var(--terminal-accent)_0,transparent_44%),radial-gradient(circle_at_84%_78%,#3a3a32_0,transparent_48%)]" />
        <div className="absolute inset-0 flex items-center justify-center">
          <Music size={44} className="text-white/12" />
        </div>
      </div>
    );
  }
  return (
    <img
      key={attempt}
      src={src}
      alt={alt}
      crossOrigin={attempts[attempt] ? 'anonymous' : undefined}
      onError={() => setAttempt((a) => a + 1)}
      className={`absolute inset-0 h-full w-full ${
        blur
          ? 'scale-110 object-cover blur-2xl brightness-[0.35]'
          : 'object-contain'
      }`}
      draggable={false}
    />
  );
}

function KaraVideo({
  kara,
  active,
  warm,
  muted,
  onToggleMute,
}: {
  kara: Kara;
  active: boolean;
  warm: boolean;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const poster = karaPoster(kara);
  const vidRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  /* tải trước slide kế tiếp (sau khi bài hiện tại đã kịp chạy) để vuốt là phát ngay */
  const [warmNow, setWarmNow] = useState(false);
  useEffect(() => {
    if (!warm) return;
    const t = setTimeout(() => setWarmNow(true), 1200);
    return () => clearTimeout(t);
  }, [warm]);

  /* chuỗi nguồn dự phòng: hardsub (có lời) → media gốc, mỗi nguồn thử
     no-cors trước rồi cors-mode */
  const sources = React.useMemo(() => {
    const list: { url: string; cors: boolean }[] = [];
    for (const url of [karaVideo(kara), karaRawVideo(kara)]) {
      if (url) {
        // cors-mode TRƯỚC: kara.moe đặt CORP:same-origin nên tải plain bị trình duyệt
        // chặn rồi mới báo lỗi (mất vài giây), còn cors-mode vượt qua CORP (ACAO:*)
        // và phát được ngay — plain chỉ còn là dự phòng cuối
        list.push({ url, cors: true });
        list.push({ url, cors: false });
      }
    }
    return list;
  }, [kara]);

  const [attempt, setAttempt] = useState(0);
  const current = sources[attempt];
  const dead = !current;

  useEffect(() => {
    const v = vidRef.current;
    if (!v) return;
    if (active && !dead) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
  }, [active, dead, attempt]);

  /* React chỉ set thuộc tính muted lúc mount, không cập nhật khi prop đổi —
     phải đồng bộ thủ công qua ref, không thì bấm loa không bao giờ có tiếng. */
  useEffect(() => {
    const v = vidRef.current;
    if (v) v.muted = muted;
  }, [muted, attempt]);

  const togglePlay = () => {
    const v = vidRef.current;
    if (!v || dead) return;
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
      {/* nền mờ tràn màn hình như TikTok */}
      <PosterLayer src={poster} alt="" blur />
      {/* video 16:9 luôn giữ đúng tỷ lệ, căn giữa */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative aspect-video w-full max-w-[calc(100dvh_*_16/9)]">
          <PosterLayer src={poster} alt={karaTitle(kara)} />
          {current && (
            <video
              key={attempt}
              ref={vidRef}
              src={current.url}
              crossOrigin={current.cors ? 'anonymous' : undefined}
              muted={muted}
              loop
              playsInline
              preload={active || warmNow ? 'auto' : 'none'}
              onClick={togglePlay}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => setAttempt((a) => a + 1)}
              className="absolute inset-0 h-full w-full cursor-pointer object-contain"
            />
          )}
          {/* nút phát lớn ở giữa */}
          {!dead && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Tạm dừng' : 'Phát'}
              className={`absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--terminal-accent)]/40 bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_18px_50px_rgba(var(--terminal-accent-rgb),0.22)] transition-all duration-200 hover:scale-105 ${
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
          {dead && (
            <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/12 bg-black/55 px-4 py-2.5 text-[12px] text-white/80 backdrop-blur">
                <VideoOff size={15} /> Không phát được video này
              </div>
              <button
                type="button"
                onClick={() => setAttempt(0)}
                className="flex h-10 items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-4 text-[12px] font-semibold text-[var(--terminal-accent-contrast)] transition-transform hover:scale-105"
              >
                <RefreshCw size={14} /> Thử lại
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

function Chip({ children, lime = false }: { children: React.ReactNode; lime?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium ${
        lime
          ? 'bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)]'
          : 'border border-white/12 bg-black/35 text-white/80 backdrop-blur'
      }`}
    >
      {children}
    </span>
  );
}

function Slide({
  kara,
  active,
  warm,
  muted,
  onToggleMute,
  fav,
  onToggleFav,
  copied,
  onCopy,
}: {
  kara: Kara;
  active: boolean;
  warm: boolean;
  muted: boolean;
  onToggleMute: () => void;
  fav: boolean;
  onToggleFav: () => void;
  copied: boolean;
  onCopy: () => void;
}) {
  const title = karaTitle(kara);
  const series = karaSeries(kara);
  const type = karaType(kara);
  const singer = karaSinger(kara);

  return (
    <div className="relative h-full w-full shrink-0 snap-start overflow-hidden bg-[#0b0b0b]">
      <KaraVideo kara={kara} active={active} warm={warm} muted={muted} onToggleMute={onToggleMute} />

      {/* gradient dưới để caption đọc rõ */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

      {/* caption góc dưới trái như TikTok */}
      <div className="absolute bottom-5 left-4 right-[84px] z-20 max-w-[620px] sm:left-6">
        <div className="flex items-start gap-2">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] sm:text-[17px]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCopy}
            aria-label="Sao chép tên bài hát"
            title="Sao chép tên bài hát"
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/12 text-white/90 backdrop-blur transition-colors hover:bg-white/22"
          >
            {copied ? <Check size={14} className="text-[var(--terminal-accent)]" /> : <Copy size={14} />}
          </button>
        </div>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12px] text-white/75 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
          {series && <span className="font-semibold text-white">{series}</span>}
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
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {singer && <Chip>{singer}</Chip>}
          <Chip lime>karaoke có lời</Chip>
          {kara.langs?.[0]?.short && <Chip>{kara.langs[0].short}</Chip>}
        </div>
      </div>

      {/* cột nút hành động bên phải như TikTok */}
      <div className="absolute bottom-6 right-2 z-20 flex flex-col items-center gap-5 sm:right-4">
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/12 text-white backdrop-blur transition-colors hover:bg-white/22"
          >
            {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <span className="text-[10px] font-semibold text-white/85 drop-shadow">
            {muted ? 'Bật tiếng' : 'Tắt tiếng'}
          </span>
        </div>
        <a
          href={karaPage(kara)}
          target="_blank"
          rel="noreferrer"
          aria-label="Mở trên kara.moe"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/12 text-white backdrop-blur transition-colors hover:bg-white/22"
        >
          <ExternalLink size={19} />
        </a>
        <button
          type="button"
          onClick={onCopy}
          aria-label="Sao chép tên bài hát"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/12 text-white backdrop-blur transition-colors hover:bg-white/22"
        >
          {copied ? <Check size={19} className="text-[var(--terminal-accent)]" /> : <Copy size={19} />}
        </button>
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={onToggleFav}
            aria-label={fav ? 'Bỏ yêu thích' : 'Yêu thích và lưu bài này'}
            className={`flex h-14 w-14 items-center justify-center rounded-full transition-all duration-200 ${
              fav
                ? 'scale-105 bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_12px_34px_rgba(var(--terminal-accent-rgb),0.32)]'
                : 'border border-white/15 bg-white/12 text-white backdrop-blur hover:bg-white/22'
            }`}
          >
            <Heart size={24} fill={fav ? 'currentColor' : 'none'} />
          </button>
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
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--terminal-accent)]">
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
                        <Check size={13} className="text-[var(--terminal-accent)]" />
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

/* ------------------------------------------------------------------ */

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
    <div className="relative h-full w-full">
      {/* trên cùng chỉ còn nút về trang chủ */}
      <Link
        href="/"
        className="absolute top-4 left-4 z-30 inline-flex items-center gap-2 bg-white/10 backdrop-blur-md text-white border border-white/15 font-bold text-[0.85rem] pl-4 pr-5 py-2.5 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.35)] hover:-translate-y-0.5 hover:bg-white/15 transition-all"
      >
        <House size={16} /> Về trang chủ
      </Link>

      {/* hai icon tròn nhỏ ở trên phải — không phải thanh menu */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowFavs(true)}
          aria-label="Bài hát đã lưu"
          title="Bài hát đã lưu"
          className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.35)] transition-all hover:-translate-y-0.5 hover:bg-white/15"
        >
          <ListMusic size={18} />
          {favs.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--terminal-accent)] px-1 text-[10px] font-bold text-[var(--terminal-accent-contrast)]">
              {favs.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => load(true)}
          aria-label="Bài mới ngẫu nhiên"
          title="Bài mới ngẫu nhiên"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--terminal-accent)] text-[var(--terminal-accent-contrast)] shadow-[0_10px_28px_rgba(0,0,0,0.35)] transition-transform hover:scale-105"
        >
          <Shuffle size={18} />
        </button>
      </div>

      {/* feed dọc kiểu TikTok */}
      <div className="h-full w-full overflow-hidden">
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
              className="flex h-11 items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-5 text-[13px] font-semibold text-[var(--terminal-accent-contrast)]"
            >
              <RefreshCw size={15} /> Thử lại
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3.5">
            <Loader2 size={30} className="animate-spin text-[var(--terminal-accent)]" />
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
                active={i === idx}
                warm={i === idx + 1}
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
                <Loader2 size={26} className="animate-spin text-[var(--terminal-accent)]" />
              </div>
            )}
          </div>
        )}

        {/* toast */}
        {toast && (
          <div className="absolute left-1/2 top-[80px] z-40 -translate-x-1/2 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-2 rounded-full border border-[var(--terminal-accent)]/35 bg-[var(--terminal-accent)] px-4 py-2.5 text-[12px] font-semibold text-[var(--terminal-accent-contrast)] shadow-[0_18px_50px_rgba(var(--terminal-accent-rgb),0.22)]">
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
    </div>
  );
}

/* ------------------------------------------------------------------ */

export default function MusicPage() {
  return (
    <Suspense
      fallback={<div className="min-h-screen w-full bg-[#0b0b0b]"></div>}
    >
      {/* giao diện TikTok toàn màn hình — không menu, chỉ nút về trang chủ */}
      <div className="fixed inset-0 overflow-hidden bg-[#0b0b0b] text-white">
        <MusicFeed />
      </div>
    </Suspense>
  );
}
