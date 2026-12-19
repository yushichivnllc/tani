// Kara.moe (Karaoke Mugen) — random karaoke feed data layer.
// API: GET https://kara.moe/api/karas/search?random=N&size=N&safeOnly=true
//   `random=N` returns a fresh pool of N random safe karas (verified).
// Media (verified from kmexplorer LivePlayer.vue + kara.moe karaoke pages):
//   poster https://kara.moe/previews/{kid}.{mediasize}.25.avif
//   video  https://kara.moe/hardsubs/{hardsubbed_mediafile}
// The server sends ACAO:* but helmet sets CORP:same-origin, so media must try a
// plain load first and retry with crossOrigin="anonymous" (cors mode bypasses
// CORP and ACAO:* allows it) — see MediaWithFallback in the page.

export interface Kara {
  kid: string;
  titles: Record<string, string>;
  titles_default_language: string;
  songname: string;
  year: number | null;
  duration: number;
  mediasize: number;
  hardsubbed_mediafile?: string | null;
  mediafile: string;
  songorder: number | null;
  flag_sensitive_content?: boolean;
  series: { name: string }[];
  singers: { name: string }[];
  songtypes: { name: string }[];
  songwriters: { name: string }[];
  langs: { name: string; short?: string | null }[];
}

interface KaraSearchResponse {
  infos: { count: number; from: number; to: number };
  content: Kara[];
}

export const KARA_API = 'https://kara.moe/api/karas/search';

export async function fetchRandomKaras(count = 10): Promise<Kara[]> {
  const url = `${KARA_API}?random=${count}&size=${count}&from=0&safeOnly=true`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`kara.moe API ${res.status}`);
  const json = (await res.json()) as KaraSearchResponse;
  return (json.content || []).filter((k) => !k.flag_sensitive_content);
}

/** "Kimi no Hitomi ni Koi Shiteru" — the copyable title. */
export function karaTitle(k: Kara): string {
  return (
    k.titles[k.titles_default_language] ||
    k.titles.qro ||
    k.titles.eng ||
    k.titles.jpn ||
    Object.values(k.titles)[0] ||
    k.songname
  );
}

export function karaSeries(k: Kara): string {
  return k.series?.[0]?.name || '';
}

export function karaSinger(k: Kara): string {
  return k.singers?.map((s) => s.name).join(', ') || '';
}

/** "ED1" / "OP" / "IN" */
export function karaType(k: Kara): string {
  const t = k.songtypes?.[0]?.name || '';
  return k.songorder ? `${t}${k.songorder}` : t;
}

export function karaDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function karaPoster(k: Kara): string {
  return `https://kara.moe/previews/${k.kid}.${k.mediasize}.25.avif`;
}

export function karaVideo(k: Kara): string {
  return k.hardsubbed_mediafile
    ? `https://kara.moe/hardsubs/${k.hardsubbed_mediafile}`
    : '';
}

/** Video gốc (chưa đính phụ đề) — dự phòng khi hardsub lỗi/404. */
export function karaRawVideo(k: Kara): string {
  return k.mediafile ? `https://kara.moe/downloads/medias/${k.mediafile}` : '';
}

export function karaPage(k: Kara): string {
  return `https://kara.moe/kara/${k.kid}`;
}

/* ---------- favorites (localStorage) ---------- */

export interface FavSong {
  kid: string;
  title: string;
  songname: string;
  series: string;
  type: string;
  singer: string;
  year: number | null;
  duration: number;
  addedAt: number;
}

const FAV_KEY = 'tanime_music_favs';

export function loadFavs(): FavSong[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAV_KEY);
    return raw ? (JSON.parse(raw) as FavSong[]) : [];
  } catch {
    return [];
  }
}

export function saveFavs(favs: FavSong[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  } catch {
    /* storage full/unavailable */
  }
}

export function toFav(k: Kara): FavSong {
  return {
    kid: k.kid,
    title: karaTitle(k),
    songname: k.songname,
    series: karaSeries(k),
    type: karaType(k),
    singer: karaSinger(k),
    year: k.year,
    duration: k.duration,
    addedAt: Date.now(),
  };
}
