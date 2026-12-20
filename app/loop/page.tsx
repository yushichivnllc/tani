'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Globe, Play, Volume2, VolumeX, Clapperboard, Film, Youtube } from 'lucide-react';

/**
 * AMV Feed — feed video anime edit kiểu TikTok, nguồn: https://amv.to/
 * (AMV.to — "the community AMV index": 385 AMV tổng hợp từ YouTube).
 *
 * Mỗi thẻ phát qua player nhúng YouTube privacy-enhanced (youtube-nocookie) — luôn
 * phát được trong app; bìa từ i.ytimg.com. Điều khiển phát/tắt tiếng qua postMessage
 * (enablejsapi). Link bài gốc: amv.to/v/{id} + youtube.com/watch?v={id}.
 * "Chế độ nhúng" trên phải = xem chính trang amv.to trong app.
 */

type AmvEntry = {
  yt: string;
  title: string;
  editor: string;
  anime: string;
  duration: string;
  thumb: 'maxresdefault' | 'sddefault' | 'hqdefault';
};

const SITE = 'https://amv.to/';

/** Dữ liệu lấy từ amv.to (trang chủ: spotlight + trending; /browse?sort=newest: fresh edits) */
const AMV_ENTRIES: AmvEntry[] = [
  {
    yt: 'MoU2rJ29CzY',
    title: "Marino - I'm Doing Fine (Official AMV)",
    editor: 'Marino',
    anime: 'Multi-anime',
    duration: '1:43',
    thumb: 'maxresdefault',
  },
  {
    yt: 'ErBpk4A8lo4',
    title: 'Jujutsu Kaisen "Jane Juliet VS Yuta" | The Long Faces - Jane [AMV]',
    editor: 'Noves',
    anime: 'Jujutsu Kaisen',
    duration: '3:07',
    thumb: 'sddefault',
  },
  {
    yt: 'NTo6uPWJWFY',
    title: "Bakugo x I'm Still Standing AMV #mha #bakugo #anime",
    editor: 'Jolly Jovanni',
    anime: 'Boku no Hero Academia',
    duration: '2:59',
    thumb: 'maxresdefault',
  },
  {
    yt: 'zQGQLEE1nQs',
    title: 'Darkside「AMV」Anime Mix',
    editor: 'UnClonable',
    anime: 'Multi-anime',
    duration: '2:55',
    thumb: 'maxresdefault',
  },
  {
    yt: 'af2fxoBfuXE',
    title: 'Fool Night X All In - Marino [AMV]',
    editor: 'Spider Studio',
    anime: 'Fool Night',
    duration: '2:04',
    thumb: 'maxresdefault',
  },
  {
    yt: '9vz4aCMRn-I',
    title: 'Heathens - FOOL NIGHT | Anime Music Video',
    editor: 'AKXO',
    anime: 'Fool Night',
    duration: '1:23',
    thumb: 'maxresdefault',
  },
  {
    yt: '2cIYuOGNFLE',
    title: 'GOJO 『AMV』Whatever it Takes | JUJUTSU KAISEN',
    editor: 'AKSHIT',
    anime: 'Jujutsu Kaisen',
    duration: '3:38',
    thumb: 'maxresdefault',
  },
  {
    yt: '4F_Gq6DMqGA',
    title: 'Demon Slayer 「AMV」Darkside – Enter the Darkness',
    editor: 'AKSHIT',
    anime: 'Kimetsu no Yaiba',
    duration: '2:51',
    thumb: 'maxresdefault',
  },
  {
    yt: 'MWIKtEdxKgY',
    title: 'Die With a Smile 4K - [Gojo x Geto AMV - Bruno Mars] - Paitan',
    editor: 'Paitan',
    anime: 'Jujutsu Kaisen',
    duration: '1:30',
    thumb: 'maxresdefault',
  },
  {
    yt: 'H1Q5zPXbefU',
    title: 'Gojo X Yuta 👑 - Amor em Deus "200K Special 🎉"「AMV/EDIT」4K',
    editor: 'sanchezae',
    anime: 'Jujutsu Kaisen',
    duration: '1:03',
    thumb: 'maxresdefault',
  },
  {
    yt: 'sGmbR-lWOHE',
    title: 'Solo Leveling "Jeju Island Arc" - SLAVA FUNK! [Edit/AMV] 4K!',
    editor: 'Blubz',
    anime: 'Solo Leveling',
    duration: '2:07',
    thumb: 'maxresdefault',
  },
  {
    yt: 'DgGMye4y6nA',
    title: 'Masked Wolf - Astronaut in the Ocean (AMV)',
    editor: "Diablo AMV's 魔",
    anime: 'Jujutsu Kaisen',
    duration: '2:32',
    thumb: 'maxresdefault',
  },
  {
    yt: 'JHW8xB0Gd9M',
    title: 'Jiraiya [AMV] - Bring Me Back To Life [HD]',
    editor: 'Naruto 4U',
    anime: 'NARUTO',
    duration: '3:34',
    thumb: 'maxresdefault',
  },
  {
    yt: 'rtKco1tCoV8',
    title: 'Levi Ackerman - Bring Me To Life AMV',
    editor: 'Vysel',
    anime: 'Shingeki no Kyojin',
    duration: '3:56',
    thumb: 'sddefault',
  },
  {
    yt: 'w0lH5rLG4xA',
    title: 'Suzume | A Suzume no Tojimari AMV',
    editor: 'Tranquility',
    anime: 'Suzume no Tojimari',
    duration: '3:57',
    thumb: 'maxresdefault',
  },
  {
    yt: 'J3fXmSdG0y4',
    title: 'Heaven -「AMV」- Anime MV',
    editor: 'Light Raider',
    anime: 'Multi-anime',
    duration: '4:29',
    thumb: 'maxresdefault',
  },
];

const thumbUrl = (e: AmvEntry) => `https://i.ytimg.com/vi/${e.yt}/${e.thumb}.jpg`;
const watchUrl = (e: AmvEntry) => `https://www.youtube.com/watch?v=${e.yt}`;
const amvUrl = (e: AmvEntry) => `https://amv.to/v/${e.yt}`;

/** Player nhúng YouTube privacy-enhanced — phát được từ mọi trang */
function embedSrc(e: AmvEntry): string {
  return (
    `https://www.youtube-nocookie.com/embed/${e.yt}` +
    '?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1'
  );
}

/** Điều khiển player YouTube qua postMessage (enablejsapi) — retry vì iframe tải bất đồng bộ */
function postCmd(frame: HTMLIFrameElement | null, func: string): void {
  if (!frame || !frame.contentWindow) return;
  try {
    frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
  } catch {
    /* ignore */
  }
}

function sendWithRetry(frame: HTMLIFrameElement | null, func: string): () => void {
  postCmd(frame, func);
  const t1 = window.setTimeout(() => postCmd(frame, func), 700);
  const t2 = window.setTimeout(() => postCmd(frame, func), 1600);
  return () => {
    window.clearTimeout(t1);
    window.clearTimeout(t2);
  };
}

const circleBtnCls =
  'flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-black/55 text-white/90 backdrop-blur-md transition hover:scale-105 hover:text-[var(--terminal-accent)]';

function Slide({
  entry,
  index,
  active,
  muted,
  playing,
  onTogglePlay,
}: {
  entry: AmvEntry;
  index: number;
  active: boolean;
  muted: boolean;
  playing: boolean;
  onTogglePlay: () => void;
}) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!active) return;
    return sendWithRetry(frameRef.current, playing ? 'playVideo' : 'pauseVideo');
  }, [active, playing]);

  useEffect(() => {
    if (!active) return;
    return sendWithRetry(frameRef.current, muted ? 'mute' : 'unmute');
  }, [active, muted]);

  return (
    <section
      data-idx={index}
      aria-label={`AMV ${index + 1}: ${entry.title}`}
      className="relative h-[100dvh] w-full shrink-0 snap-start snap-always overflow-hidden"
    >
      {/* nền mờ từ bìa */}
      <div
        className="absolute inset-0 scale-125 bg-cover bg-center opacity-35 blur-3xl"
        style={{ backgroundImage: `url(${thumbUrl(entry)})` }}
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />

      {/* media chính */}
      <div className="relative z-10 flex h-full w-full items-center justify-center px-4 pt-24 pb-40">
        {active ? (
          <div className="relative flex w-full items-center justify-center">
            <iframe
              ref={frameRef}
              src={embedSrc(entry)}
              title={entry.title}
              className="aspect-video w-[min(94%,980px)] max-h-[62dvh] rounded-[18px] border-0 bg-black shadow-[0_30px_90px_rgba(0,0,0,0.55)]"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="no-referrer"
            />
            {/* chỉ hiện nút play khi video đang tạm dừng (đồng bộ từ onStateChange của YouTube) */}
            {!playing && (
              <button
                type="button"
                aria-label="Phát"
                onClick={onTogglePlay}
                className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition hover:scale-110"
              >
                <Play size={26} className="ml-1" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            aria-label={`Phát ${entry.title}`}
            className="group relative flex max-h-full items-center justify-center"
            onClick={() => {
              const el = document.querySelector(`section[data-idx="${index}"]`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbUrl(entry)}
              alt={entry.title}
              referrerPolicy="no-referrer"
              className="max-h-[58dvh] w-auto max-w-full rounded-[18px] object-contain shadow-[0_30px_90px_rgba(0,0,0,0.55)]"
              onError={(e) => {
                e.currentTarget.src = `https://i.ytimg.com/vi/${entry.yt}/hqdefault.jpg`;
              }}
            />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition group-hover:scale-110">
              <Play size={26} className="ml-1" />
            </span>
          </button>
        )}
      </div>

      {/* caption dưới cùng — cue TikTok */}
      <div className="absolute bottom-9 left-5 right-20 z-20">
        <div className="text-[14px] font-black text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
          {entry.editor}
        </div>
        <div className="mt-0.5 text-[11px] font-bold text-white/70 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
          {entry.anime} · {entry.duration}
        </div>
        <p className="mt-1.5 line-clamp-2 max-w-[520px] text-[12px] font-semibold leading-relaxed text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
          {entry.title}
        </p>
      </div>

      {/* rail phải — cue TikTok */}
      <div className="absolute bottom-28 right-4 z-20 flex flex-col items-center gap-3">
        <a
          href={amvUrl(entry)}
          target="_blank"
          rel="noreferrer"
          aria-label="Xem trên amv.to"
          title="Xem trên amv.to"
          className={circleBtnCls}
        >
          <Globe size={17} />
        </a>
        <a
          href={watchUrl(entry)}
          target="_blank"
          rel="noreferrer"
          aria-label="Xem trên YouTube"
          title="Xem trên YouTube"
          className={circleBtnCls}
        >
          <Youtube size={17} />
        </a>
      </div>
    </section>
  );
}

function LoopFeed() {
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [embed, setEmbed] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);

  // đồng bộ trạng thái phát/tạm dừng từ player YouTube (onStateChange qua postMessage)
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!String(ev.origin).includes('youtube')) return;
      let d: { event?: string; info?: number } | null = null;
      try {
        d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
      } catch {
        return;
      }
      if (d && d.event === 'onStateChange' && typeof d.info === 'number') {
        if (d.info === 1) setPlaying(true);
        else if (d.info === 2) setPlaying(false);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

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
            <Clapperboard size={13} className="text-[var(--terminal-accent)]" /> AMV Feed · amv.to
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
            aria-label="Chế độ nhúng amv.to"
            title="Chế độ nhúng amv.to"
            onClick={() => setEmbed((v) => !v)}
            className={`${circleBtnCls} ${embed ? 'border-[var(--terminal-accent)] text-[var(--terminal-accent)]' : ''}`}
          >
            <Film size={16} />
          </button>
          <a
            href={SITE}
            target="_blank"
            rel="noreferrer"
            aria-label="Mở amv.to"
            title="Mở amv.to"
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
            src={SITE}
            title="amv.to"
            className="h-full w-full flex-1 border-0 bg-black"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
            referrerPolicy="no-referrer"
          />
          <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-black/80 px-4 py-2.5 text-[11px] font-semibold text-white/60">
            <Globe size={12} className="text-[var(--terminal-accent)]" />
            Đang nhúng amv.to — nếu khung trắng, hãy mở bằng nút ngoài cùng bên phải.
          </div>
        </div>
      ) : (
        <div
          ref={trackRef}
          className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain"
          style={{ scrollbarWidth: 'none' }}
        >
          {AMV_ENTRIES.map((e, i) => (
            <Slide
              key={e.yt}
              entry={e}
              index={i}
              active={i === activeIdx}
              muted={muted}
              playing={playing}
              onTogglePlay={() => setPlaying(true)}
            />
          ))}
          <section className="flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col items-center justify-center gap-4 px-6 text-center">
            <Clapperboard size={34} className="text-[var(--terminal-accent)]" />
            <p className="max-w-[380px] text-[13px] font-semibold text-white/70">
              Hết feed rồi — khám phá thêm hàng trăm AMV khác tại amv.to (community AMV index).
            </p>
            <a
              href={`${SITE}browse?sort=newest`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--terminal-accent)] px-6 py-3 text-[13px] font-extrabold text-[var(--terminal-accent-contrast)] hover:brightness-110 transition"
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
