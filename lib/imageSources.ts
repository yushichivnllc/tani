/* ============================================================
   Thư viện ảnh anime — gộp 4 nguồn API
   ------------------------------------------------------------
   1. Nekosia      — https://api.nekosia.cat/api/v1/images/{tag}  (SFW, không giới hạn CORS)
   2. waifu.best   — https://api.waifu.best/images?isNsfw=False...
   3. Nekos API    — https://api.nekosapi.com/v3/images/random?rating=safe...
   4. nekos.moe    — https://nekos.moe/api/v1/random/image        (lọc nsfw === false)
   Mọi nguồn đều lọc SFW, lỗi nguồn nào thì bỏ qua nguồn đó.
   ============================================================ */

export type GalleryImage = {
  id: string;
  thumb: string;
  full: string;
  /** URL dự phòng khi `full` lỗi (đuôi file khác) */
  fullAlt?: string;
  source: string;
  artist?: string;
  color?: string;
  tags?: string[];
  href?: string;
};

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const fetchJson = async (url: string, timeoutMs = 10000): Promise<any> => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

const cleanTags = (tags: any): string[] | undefined => {
  if (!Array.isArray(tags)) return undefined;
  const names = tags
    .map((t: any) => (typeof t === 'string' ? t : t?.name))
    .filter((t: any): t is string => typeof t === 'string' && t.length > 0);
  return names.length > 0 ? names.slice(0, 8) : undefined;
};

/* ── 1. Nekosia ───────────────────────────────────────────── */

const NEKOSIA_CATS = [
  'catgirl', 'cute', 'animal-ears', 'foxgirl',
  'maid', 'bunnygirl', 'elf', 'gamer-girl',
];

export const fetchNekosia = async (count = 3): Promise<GalleryImage[]> => {
  const cats = shuffle(NEKOSIA_CATS).slice(0, count);
  const results = await Promise.allSettled(
    cats.map(cat => fetchJson(`https://api.nekosia.cat/api/v1/images/${encodeURIComponent(cat)}?session=ip`))
  );
  const out: GalleryImage[] = [];
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    const d = r.value;
    const img = d?.image;
    if (!img?.original?.url) continue;
    if (d.rating && d.rating !== 'safe') continue;
    out.push({
      id: `nekosia-${d.id}`,
      thumb: img.compressed?.url || img.original.url,
      full: img.original.url,
      source: 'Nekosia',
      artist: d.attribution?.artist?.username,
      color: d.colors?.main,
      tags: cleanTags(d.tags),
      href: d.source?.url || d.attribution?.artist?.profile,
    });
  }
  return out;
};

/* ── 2. waifu.best ────────────────────────────────────────── */

export const fetchWaifuBest = async (count = 10, nsfw = false): Promise<GalleryImage[]> => {
  const d = await fetchJson(
    `https://api.waifu.best/images?isNsfw=${nsfw ? "True" : "False"}&isAnimated=False&orderBy=Random&pageSize=${count}`
  );
  const items: any[] = Array.isArray(d?.items) ? d.items : Array.isArray(d) ? d : [];
  return items
    .filter(it => it?.url && it.isNsfw === nsfw)
    .map(it => ({
      id: `waifu-${it.id}`,
      thumb: it.url,
      full: it.url,
      source: 'waifu.best',
      artist: it.artists?.[0]?.name,
      color: it.dominantColor,
      tags: cleanTags(it.tags),
      href: it.source || undefined,
    }));
};

/* ── 3. Nekos API ─────────────────────────────────────────── */

export const fetchNekosApi = async (count = 10): Promise<GalleryImage[]> => {
  const d = await fetchJson(
    `https://api.nekosapi.com/v3/images/random?rating=safe&limit=${count}`
  );
  const items: any[] = Array.isArray(d?.items) ? d.items : d?.image_url ? [d] : [];
  return items
    .filter(it => it?.image_url && it.nsfw !== true && (!it.rating || it.rating === 'safe'))
    .map(it => ({
      id: `nekosapi-${it.id}`,
      thumb: it.image_url,
      full: it.image_url,
      source: 'Nekos API',
      artist: it.artist?.name,
      color: it.color_dominant,
      tags: cleanTags(it.tags),
      href: it.source_url,
    }));
};

/* ── 4. nekos.moe ─────────────────────────────────────────── */

export const fetchNekosMoe = async (attempts = 6): Promise<GalleryImage[]> => {
  const results = await Promise.allSettled(
    Array.from({ length: attempts }, () => fetchJson('https://nekos.moe/api/v1/random/image'))
  );
  const out: GalleryImage[] = [];
  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    const img = r.value?.images?.[0] || r.value?.image;
    if (!img?.id) continue;
    if (img.nsfw !== false) continue; // chỉ giữ ảnh SFW
    out.push({
      id: `nekosmoe-${img.id}`,
      thumb: `https://nekos.moe/thumbnail/${img.id}`,
      full: `https://nekos.moe/image/${img.id}.jpeg`,
      fullAlt: `https://nekos.moe/image/${img.id}.png`,
      source: 'nekos.moe',
      artist: img.artist,
      tags: cleanTags(img.tags),
    });
  }
  return out;
};

/* ── Gộp tất cả ───────────────────────────────────────────── */

export const fetchGalleryBatch = async (nsfw = false): Promise<GalleryImage[]> => {
  // Nguồn này có trường phân loại NSFW rõ ràng; không trộn ảnh từ các nguồn khác.
  if (nsfw) return shuffle(await fetchWaifuBest(20, true));
  const settled = await Promise.allSettled([
    fetchNekosia(3),
    fetchWaifuBest(10),
    fetchNekosApi(10),
    fetchNekosMoe(6),
  ]);
  const all: GalleryImage[] = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') all.push(...r.value);
  }
  return shuffle(all);
};

export const mergeUnique = (prev: GalleryImage[], next: GalleryImage[]): GalleryImage[] => {
  const seen = new Set(prev.map(i => i.id));
  return [...prev, ...next.filter(i => !seen.has(i.id))];
};
