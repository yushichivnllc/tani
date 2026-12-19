// Chikari.moe novel data layer.
//
// Transport reality (probed 2026-12-19):
// - chikari.moe API = JSON, but sends NO Access-Control-Allow-Origin: fetch() from
//   the app origin is blocked in real browsers (verified via XHR probe page).
// - chikari sits behind a Cloudflare interactive challenge for datacenter IPs
//   (allorigins and friends get the 403 challenge page).
// - translate.goog (Google-Translate proxy) DOES proxy chikari pages + API paths,
//   but its responses are also CORS-blocked for reading.
// => Data channels race best-effort (server proxy with browser impersonation first);
//    the UI falls back to IFRAME rendering (readerFrameUrl / searchFrameUrl) which
//    needs no CORS at all.

export class NovelError extends Error {
  kind: "network" | "parse" | "http";
  constructor(message: string, kind: "network" | "parse" | "http" = "network") {
    super(message);
    this.name = "NovelError";
    this.kind = kind;
  }
}

const API = "https://chikari.moe";
// Google-Translate proxy of chikari — used for iframe display (vi/en) and as a
// last-ditch API channel (its bytes are readable only when a proxy leg wraps it).
const TG = "https://chikari-moe.translate.goog";
const TG_Q = "_x_tr_sl=en&_x_tr_hl=en";
const tg = (path: string, vi: boolean) => `${TG}${path}${path.includes("?") ? "&" : "?"}${TG_Q}&_x_tr_tl=${vi ? "vi" : "en"}`;

export type NovelListSort = "recent" | "views" | "rating";
export type NovelStatus = "releasing" | "completed" | "cancelled";

export interface NovelListItem {
  id: string; // slug
  cover: string;
  title: string;
  rating: number; // 0..10 (chikari scale) -> shown /10
  views: number;
  chapterCount: number;
  status: NovelStatus | "unknown";
  nsfw: boolean;
  updatedAt?: string;
}

export interface NovelChapter {
  number: number; // chikari uses FLOAT chapter numbers — keep numeric
  title?: string;
  volume?: string;
}

export interface NovelDetail {
  id: string;
  title: string;
  cover: string;
  description: string;
  authors: string[];
  genres: string[];
  tags: string[];
  status: string;
  rating: number;
  ratingCount: number;
  views: number;
  chapterCount: number;
  latestNumber: number;
  chapters: NovelChapter[];
}

// ---------- fetch plumbing ----------

const TIMEOUT = 9000;

async function get(url: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json, text/plain, */*" } });
    if (!res.ok) throw new NovelError(`HTTP ${res.status}`, "http");
    return await res.text();
  } catch (e) {
    if (e instanceof NovelError) throw e;
    throw new NovelError(e instanceof Error ? e.message : "network error", "network");
  } finally {
    clearTimeout(timer);
  }
}

function tryParse(text: string): unknown | undefined {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Candidate URLs for one API path across all transport legs. */
function channels(path: string): string[] {
  const u = `${API}${path}`;
  const enc = encodeURIComponent(u);
  return [
    `/api/novel?u=${enc}`, // same-origin server proxy (browser impersonation server-side)
    u, // direct (works only if CORS ever opens up)
    tg(path, false), // google translate proxy (api passthrough; CORS likely blocked)
    `https://api.allorigins.win/raw?url=${enc}`,
    `https://api.allorigins.win/get?url=${enc}`,
    `https://api.codetabs.com/v1/proxy?quest=${enc}`,
    `https://corsproxy.io/?url=${enc}`,
    `https://test.cors.workers.dev/?${u}`,
  ];
}

/**
 * Race all transport legs; first body accepted by `accept` wins.
 * `accept` returns the parsed payload or undefined to reject a leg.
 */
async function race<T>(path: string, accept: (data: unknown, raw: string) => T | undefined): Promise<T> {
  const errs: string[] = [];
  let resolved = false;

  return new Promise<T>((resolve, reject) => {
    const done = (fn: () => void) => {
      if (resolved) return;
      resolved = true;
      fn();
    };

    for (const url of channels(path)) {
      get(url)
        .then((raw) => {
          if (resolved) return;
          // allorigins /get wraps as {contents, …}
          const wrapped = tryParse(raw) as { contents?: unknown } | undefined;
          let data: unknown;
          if (wrapped && typeof wrapped === "object" && "contents" in wrapped && typeof wrapped.contents === "string") {
            data = tryParse(wrapped.contents);
            if (data === undefined) data = wrapped.contents;
          } else {
            data = tryParse(raw);
            if (data === undefined) data = raw;
          }
          const out = accept(data, raw);
          if (out !== undefined) done(() => resolve(out));
          else errs.push(`${url.slice(0, 60)}: shape`);
        })
        .catch((e) => {
          errs.push(`${url.slice(0, 60)}: ${e instanceof Error ? e.message : e}`);
        });
    }

    // Full-set failure fallback: after the fastest legs had their shot, if nothing
    // resolved within TIMEOUT + margin, give up.
    setTimeout(() => {
      done(() => reject(new NovelError(`Không tải được dữ liệu chikari.moe (${errs.length} kênh lỗi)`)));
    }, TIMEOUT + 3000);
  });
}

// ---------- shape guards ----------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function asNum(v: unknown, d = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : d;
}

function asStr(v: unknown, d = ""): string {
  return typeof v === "string" ? v : d;
}

function mapItem(r: Record<string, unknown>): NovelListItem {
  return {
    id: asStr(r.slug),
    cover: asStr(r.cover_url),
    title: asStr(r.title, asStr(r.slug, "Không rõ")),
    rating: asNum(r.rating, 0),
    views: asNum(r.views),
    chapterCount: asNum(r.chapter_count),
    status: (asStr(r.status) || "unknown") as NovelListItem["status"],
    nsfw: r.is_nsfw === true,
    updatedAt: asStr(r.last_chapter_at) || undefined,
  };
}

function mapChapter(r: Record<string, unknown>): NovelChapter {
  return {
    number: asNum(r.number),
    title: asStr(r.title) || undefined,
    volume: asStr(r.volume) || undefined,
  };
}

// ---------- public API ----------

export async function fetchNovelList(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ items: NovelListItem[]; page: number; hasMore: boolean; sort: NovelListSort }> {
  void signal;
  void page;
  // chikari has no browse endpoint: /api/novels/search?q= is the only list source
  // (bare call returns []). Broad letters pull wide result sets; sorting/filtering
  // and "load more" are applied client-side.
  const q = query.trim() || "a";
  const items = await race<NovelListItem[]>(`/api/novels/search?q=${encodeURIComponent(q)}`, (data) => {
    if (!Array.isArray(data)) return undefined;
    return data.filter(isRecord).map(mapItem).filter((x) => x.id && !x.nsfw); // SFW only
  });
  return { items, page: 1, hasMore: false, sort: "recent" };
}

export async function fetchNovelDetail(id: string): Promise<NovelDetail> {
  const d = await race<Record<string, unknown>>(`/api/novels/${encodeURIComponent(id)}`, (data) => {
    if (!isRecord(data) || !("chapters_head" in data)) return undefined;
    return data;
  });
  const head = Array.isArray(d.chapters_head) ? d.chapters_head.filter(isRecord).map(mapChapter) : [];
  const tail = Array.isArray(d.chapters_tail) ? d.chapters_tail.filter(isRecord).map(mapChapter) : [];
  const seen = new Set<number>();
  const chapters = [...head, ...tail].filter((c) => (seen.has(c.number) ? false : (seen.add(c.number), true)));
  return {
    id: asStr(d.slug, id),
    title: asStr(d.title, asStr(d.name, "Không rõ")),
    cover: asStr(d.cover_url),
    description: asStr(d.description),
    authors: Array.isArray(d.authors) ? d.authors.filter(isRecord).map((a) => asStr(a.name)).filter(Boolean) : [],
    genres: Array.isArray(d.genres) ? d.genres.filter(isRecord).map((g) => asStr(g.name)).filter(Boolean) : [],
    tags: Array.isArray(d.tags) ? d.tags.filter(isRecord).map((t) => asStr(t.name)).filter(Boolean) : [],
    status: asStr(d.status, "unknown"),
    rating: asNum(d.rating),
    ratingCount: asNum(d.rating_count),
    views: asNum(d.views),
    chapterCount: asNum(d.chapter_count),
    latestNumber: asNum(d.latest_number, asNum(d.latest_chapter, 1)),
    chapters,
  };
}

/** Raw plain-text content of one chapter (JSON {content} or raw text). */
export async function fetchChapterContent(novelId: string, chapterNumber: number): Promise<string> {
  return race<string>(`/api/novels/${encodeURIComponent(novelId)}/chapters/${chapterNumber}`, (data, raw) => {
    if (isRecord(data) && typeof data.content === "string") return data.content;
    if (isRecord(data) && isRecord(data.chapter) && typeof data.chapter.content === "string") return data.chapter.content;
    if (typeof data === "string" && data.trim() && !/^\s*</.test(data) && !/Just a moment/i.test(data)) return data;
    // raw text (text/plain response)
    if (raw && raw.trim() && raw !== data && !/^\s*</.test(raw) && !/Just a moment/i.test(raw)) return raw;
    return undefined;
  });
}

// ---------- iframe display layer (no CORS needed) ----------
// The reader and browse fall back to embedding chikari itself — directly first,
// through the Google-Translate proxy for the Vietnamese/original toggle.

export function readerFrameUrl(slug: string, chapter: number, vi: boolean): string {
  return tg(`/novels/${slug}/${chapter}`, vi);
}

export function readerDirectUrl(slug: string, chapter: number): string {
  return `${API}/novels/${slug}/${chapter}`;
}

export function searchFrameUrl(vi: boolean): string {
  return tg(`/search?type=novel`, vi);
}

export function novelWebUrl(slug: string): string {
  return `${API}/novels/${slug}`;
}
