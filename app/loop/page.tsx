'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Globe, Pause, Play, Volume2, VolumeX, Clapperboard, Film } from 'lucide-react';

/**
 * AMV Feed — feed video anime edit kiểu TikTok lấy từ loopvember.vision
 * (AMV Loop Challenge #loopvember26 / #amvvision, xem https://loopvember.vision/#explore).
 *
 * Mỗi thẻ: bìa + video clip gốc của loopvember (pattern /media/{tk|ig}/{id}.mp4, .avc.mp4, .hevc.mp4
 * — mirrorFor() trong app.js của web nguồn). Nếu nguồn chặn/phát không nổi (timeout ~2.6s hoặc lỗi)
 * → tự chuyển sang player nhúng chính chủ TikTok/Instagram (luôn phát được trong app).
 * "Chế độ nhúng" trên phải = xem chính trang loopvember.vision trong app.
 */

type LoopEntry = {
  author: string;
  platform: 'TikTok' | 'Instagram';
  date: string;
  caption: string;
  cover: string;
};

const SITE = 'https://loopvember.vision/';

const LOOP_ENTRIES: LoopEntry[] = [
  {
    author: 'varth.vfx',
    platform: 'TikTok',
    date: '2026-11-30',
    caption: '#loopvember26 | DM me for work #mograph #motiongraphics #jujutsukaisen #amvvision',
    cover: 'https://loopvember.vision/media/tk/7714185977702419718.jpg?p=2',
  },
  {
    author: 'fallbackicecream',
    platform: 'Instagram',
    date: '2026-11-30',
    caption: 'loopvember2026 #amvvision',
    cover: 'https://loopvember.vision/media/ig/DgZISH_OawT.webp?p=2',
  },
  {
    author: 'Ricodu2mxch',
    platform: 'TikTok',
    date: '2026-11-30',
    caption: 'Loopvember 2 #amvvision #anbublackops #naurto #edit #animeedit',
    cover: 'https://loopvember.vision/media/tk/7714163563580886302.jpg?p=2',
  },
  {
    author: 'hostacv',
    platform: 'Instagram',
    date: '2026-11-30',
    caption: 'Inexcusable Evil | Puresnow - Forever | Loopvember2026 | #amv #amvedit #amvvision #edit #animeedit',
    cover: 'https://loopvember.vision/media/ig/DgYYTzkoADb.webp?p=2',
  },
  {
    author: 'sirapxt_xyz',
    platform: 'TikTok',
    date: '2026-11-30',
    caption: 'Friends #loopvember26 #amvvision #overedittor #aftereffects',
    cover: 'https://loopvember.vision/media/tk/7713970512250064149.jpg?p=2',
  },
  {
    author: 'yomarhh.aep',
    platform: 'Instagram',
    date: '2026-11-30',
    caption: '#amvvision #loopvember26 #loopvember',
    cover: 'https://loopvember.vision/media/ig/DgXT4-DOwTR.webp?p=2',
  },
  {
    author: 'choco_ae',
    platform: 'TikTok',
    date: '2026-11-30',
    caption: 'poopy edit :(',
    cover: 'https://loopvember.vision/media/tk/7713839008299683103.jpg?p=2',
  },
  {
    author: 'kingkylr09',
    platform: 'TikTok',
    date: '2026-11-29',
    caption: 'loopvember🙂 | Vintage Vuitton-Earfzilla (FLCL Edit) || 30+ hours || #flcl #amvedit #amv #anime #animeedit #amvvision',
    cover: 'https://loopvember.vision/media/tk/7713793663905697037.jpg?p=2',
  },
  {
    author: 'Ricodu2mxch',
    platform: 'TikTok',
    date: '2026-11-29',
    caption: 'first post #loopvember #amvvision #animeedit #amv #mobpsycho',
    cover: 'https://loopvember.vision/media/tk/7713741278000745759.jpg?p=2',
  },
  {
    author: 'justknivess',
    platform: 'Instagram',
    date: '2026-11-29',
    caption: "「I Don't Know」 #loopvember26 #amvvision #lofi #amvedit #animeedit #amv",
    cover: 'https://loopvember.vision/media/ig/DgVwgQku3kp.webp?p=2',
  },
  {
    author: 'frost.cz',
    platform: 'TikTok',
    date: '2026-11-29',
    caption: '|| Kakashi vs Obito || Anime Edit || #fypシ゚viral #xyzbca #animeedit #kakashi #obito',
    cover: 'https://loopvember.vision/media/tk/7713651404761468182.jpg?p=2',
  },
  {
    author: 'janxuel',
    platform: 'Instagram',
    date: '2026-11-29',
    caption: '#loopvember26 #jjk #demonslayer #amvvision',
    cover: 'https://loopvember.vision/media/ig/DgVXW-ipCKM.webp?p=2',
  },
  {
    author: 'trassz',
    platform: 'TikTok',
    date: '2026-11-29',
    caption: 'a bit of blender #loopvember26 #chainsawman #amv #amvvision #animeedit',
    cover: 'https://loopvember.vision/media/tk/7713603464466533653.webp?p=2',
  },
  {
    author: 'yuk1inai.aep',
    platform: 'Instagram',
    date: '2026-11-29',
    caption: "It's not living.",
    cover: 'https://loopvember.vision/media/ig/DgSLMptkorQ.webp?p=2',
  },
];

function entryId(cover: string): string {
  const m = /\/media\/(?:tk|ig)\/([A-Za-z0-9._-]+?)\.(?:jpe?g|png|webp|avif)/i.exec(cover);
  return m ? m[1] : '';
}

/** Ứng viên clip gốc — đúng pattern mirrorFor() của web nguồn: {base}.mp4 / .avc.mp4 / .hevc.mp4 */
function videoCandidates(cover: string): string[] {
  const base = cover.replace(/\.(jpe?g|png|webp|avif)(\?.*)?$/i, '');
  return [`${base}.mp4`, `${base}.avc.mp4`, `${base}.hevc.mp4`];
}

function postUrl(e: LoopEntry): string {
  const id = entryId(e.cover);
  if (!id) return SITE;
  return e.platform === 'TikTok'
    ? `https://www.tiktok.com/@${e.author}/video/${id}`
    : `https://www.instagram.com/p/${id}/`;
}

/** Player nhúng chính chủ — được phép nhúng từ mọi trang, luôn phát được */
function embedUrl(e: LoopEntry): string {
  const id = entryId(e.cover);
  if (!id) return '';
  return e.platform === 'TikTok'
    ? `https://www.tiktok.com/embed/v2/${id}`
    : `https://www.instagram.com/p/${id}/embed/`;
}

const circleBtnCls =
  'flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-black/55 text-white/90 backdrop-blur-md transition hover:scale-105 hover:text-[var(--terminal-accent)]';

function Slide({
  entry,
  index,
  active,
  muted,
}: {
  entry: LoopEntry;
  index: number;
  active: boolean;
  muted: boolean;
}) {
  const candidates = videoCandidates(entry.cover);
  const [srcIdx, setSrcIdx] = useState(0);
  const [stage, setStage] = useState<'video' | 'embed' | 'dead'>('video');
  const [playing, setPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const readyRef = useRef(false);

  const goFallback = () => setStage(embedUrl(entry) ? 'embed' : 'dead');

  // clip gốc phải tải metadata trong ~2.6s kể từ khi thẻ active, nếu không → nhúng
  useEffect(() => {
    if (stage !== 'video' || !active) return;
    readyRef.current = false;
    const t = window.setTimeout(() => {
      if (!readyRef.current) goFallback();
    }, 2600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, stage, srcIdx]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || stage !== 'video') return;
    if (active && playing) {
      const p = v.play();
      if (p && p.catch) p.catch(() => undefined);
    } else {
      v.pause();
    }
  }, [active, playing, srcIdx, stage]);

  const togglePlay = () => setPlaying((p) => !p);

  return (
    <section
      data-idx={index}
      aria-label={`AMV ${index + 1}: ${entry.author}`}
      className="relative h-[100dvh] w-full shrink-0 snap-start snap-always overflow-hidden"
    >
      {/* nền mờ từ bìa */}
      <div
        className="absolute inset-0 scale-125 bg-cover bg-center opacity-35 blur-3xl"
        style={{ backgroundImage: `url(${entry.cover})` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />

      {/* media chính */}
      <div className="relative z-10 flex h-full w-full items-center justify-center px-4 pt-24 pb-40">
        {stage === 'video' ? (
          <video
            key={srcIdx}
            ref={videoRef}
            src={candidates[srcIdx]}
            poster={entry.cover}
            className="max-h-full w-auto max-w-full cursor-pointer rounded-[18px] object-contain shadow-[0_30px_90px_rgba(0,0,0,0.55)]"
            loop
            muted={muted}
            playsInline
            autoPlay={active && playing}
            preload={active ? 'auto' : 'none'}
            onClick={togglePlay}
            onLoadedMetadata={() => {
              readyRef.current = true;
            }}
            onError={() => {
              const next = srcIdx + 1;
              if (next >= candidates.length) goFallback();
              else setSrcIdx(next);
            }}
          />
        ) : stage === 'embed' ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3">
            <iframe
              src={embedUrl(entry)}
              title={`AMV ${entry.author} · ${entry.platform}`}
              className="h-[70dvh] w-[min(430px,92vw)] rounded-[18px] border-0 bg-black shadow-[0_30px_90px_rgba(0,0,0,0.55)]"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="no-referrer"
            />
            <a
              href={postUrl(entry)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-black/55 px-4 py-2 text-[11px] font-bold text-white/85 backdrop-blur-md transition hover:text-[var(--terminal-accent)]"
            >
              <ExternalLink size={12} /> Không xem được? Mở bài gốc trên {entry.platform}
            </a>
          </div>
        ) : (
          <div className="relative flex max-h-full flex-col items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={entry.cover}
              alt={`Bìa ${entry.author}`}
              referrerPolicy="no-referrer"
              className="max-h-[52dvh] w-auto max-w-full rounded-[18px] object-contain shadow-[0_30px_90px_rgba(0,0,0,0.55)]"
              onError={(e) => {
                e.currentTarget.style.opacity = '0.25';
              }}
            />
            <div className="max-w-[420px] rounded-[18px] border border-white/10 bg-black/70 px-5 py-4 text-center backdrop-blur-md">
              <p className="text-[12.5px] font-bold text-white/85">
                Không phát được video này trong app — mở bài gốc để xem nhé.
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <a
                  href={postUrl(entry)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-4 py-2 text-[12px] font-extrabold text-[#111211] hover:brightness-110 transition"
                >
                  <ExternalLink size={13} /> Xem trên {entry.platform}
                </a>
                <a
                  href={SITE}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[12px] font-bold text-white hover:text-[var(--terminal-accent)] transition"
                >
                  <Globe size={13} /> loopvember.vision
                </a>
              </div>
            </div>
          </div>
        )}

        {/* nút play/pause — chỉ ở clip gốc */}
        {stage === 'video' && (
          <button
            type="button"
            aria-label={playing ? 'Tạm dừng' : 'Phát'}
            onClick={togglePlay}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition ${
              active && playing ? 'opacity-0 hover:opacity-100' : 'opacity-90'
            }`}
          >
            {playing ? <Pause size={26} /> : <Play size={26} className="ml-1" />}
          </button>
        )}
      </div>

      {/* caption dưới cùng — cue TikTok */}
      <div className="absolute bottom-9 left-5 right-20 z-20">
        <div className="text-[14px] font-black text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
          @{entry.author}
        </div>
        <div className="mt-0.5 text-[11px] font-bold text-white/70 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
          {entry.platform} · {entry.date}
          {stage === 'embed' && <span className="ml-2 rounded-full bg-white/15 px-2 py-0.5 text-[10px]">đang phát bản nhúng</span>}
        </div>
        <p className="mt-1.5 line-clamp-2 max-w-[520px] text-[12px] font-semibold leading-relaxed text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
          {entry.caption}
        </p>
      </div>

      {/* rail phải — cue TikTok */}
      <div className="absolute bottom-28 right-4 z-20 flex flex-col items-center gap-3">
        <a
          href={postUrl(entry)}
          target="_blank"
          rel="noreferrer"
          aria-label="Xem bài gốc"
          title="Xem bài gốc"
          className={circleBtnCls}
        >
          <ExternalLink size={17} />
        </a>
        <a
          href={SITE}
          target="_blank"
          rel="noreferrer"
          aria-label="Mở loopvember.vision"
          title="Mở loopvember.vision"
          className={circleBtnCls}
        >
          <Globe size={17} />
        </a>
      </div>
    </section>
  );
}

function LoopFeed() {
  const [muted, setMuted] = useState(true);
  const [embed, setEmbed] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || embed) return;
    const io = new IntersectionObserver(
      (obs) => {
        obs.forEach((en) => {
          if (en.isIntersecting && en.intersectionRatio >= 0.6) {
            const i = Number((en.target as HTMLElement).dataset.idx);
            if (!Number.isNaN(i)) setActiveIdx(i);
          }
        });
      },
      { threshold: [0.6] },
    );
    track.querySelectorAll('section[data-idx]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [embed]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0c0c0c] text-white">
      {/* thanh trên tối giản kiểu trang Nhạc */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-5 pt-5">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full border border-white/12 bg-black/55 px-4 py-2.5 text-[12px] font-extrabold text-white backdrop-blur-md transition hover:border-[var(--terminal-accent)] hover:text-[var(--terminal-accent)]"
          >
            <ArrowLeft size={15} /> Về trang chủ
          </Link>
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3.5 py-2 text-[10.5px] font-bold tracking-[0.14em] text-white/60 uppercase backdrop-blur-md sm:flex">
            <Clapperboard size={13} className="text-[var(--terminal-accent)]" /> AMV Feed · loopvember
          </span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
            title={muted ? 'Bật tiếng' : 'Tắt tiếng'}
            onClick={() => setMuted((m) => !m)}
            className={circleBtnCls}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            aria-label="Chế độ nhúng web nguồn"
            title="Chế độ nhúng web nguồn"
            onClick={() => setEmbed((v) => !v)}
            className={`${circleBtnCls} ${embed ? 'border-[var(--terminal-accent)] text-[var(--terminal-accent)]' : ''}`}
          >
            <Film size={16} />
          </button>
          <a
            href={`${SITE}#explore`}
            target="_blank"
            rel="noreferrer"
            aria-label="Mở loopvember.vision"
            title="Mở loopvember.vision"
            className={circleBtnCls}
          >
            <ExternalLink size={16} />
          </a>
        </div>
      </div>

      {embed ? (
        <div className="flex h-full w-full flex-col">
          <div className="h-[72px] shrink-0" />
          <iframe
            src={`${SITE}#explore`}
            title="loopvember.vision"
            className="h-full w-full flex-1 border-0 bg-black"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
            referrerPolicy="no-referrer"
          />
          <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-black/80 px-4 py-2.5 text-[11px] font-semibold text-white/60">
            <Globe size={12} className="text-[var(--terminal-accent)]" />
            Đang nhúng loopvember.vision — nếu khung trắng, hãy mở bằng nút ngoài cùng bên phải.
          </div>
        </div>
      ) : (
        <div
          ref={trackRef}
          className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain"
          style={{ scrollbarWidth: 'none' }}
        >
          {LOOP_ENTRIES.map((e, i) => (
            <Slide key={`${e.author}-${i}`} entry={e} index={i} active={i === activeIdx} muted={muted} />
          ))}
          <section className="flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col items-center justify-center gap-4 px-6 text-center">
            <Clapperboard size={34} className="text-[var(--terminal-accent)]" />
            <p className="max-w-[380px] text-[13px] font-semibold text-white/70">
              Hết feed rồi — xem thêm nhiều AMV loop tại loopvember.vision (thử thách vòng lặp #loopvember26).
            </p>
            <a
              href={`${SITE}#explore`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-6 py-3 text-[13px] font-extrabold text-[#111211] hover:brightness-110 transition"
            >
              <ExternalLink size={15} /> Khám phá thêm
            </a>
          </section>
        </div>
      )}
    </div>
  );
}

export default function LoopPage() {
  return (
    <Suspense fallback={null}>
      <LoopFeed />
    </Suspense>
  );
}
