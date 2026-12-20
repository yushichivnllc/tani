// Project Gutenberg data layer via the Gutendex API (https://gutendex.com).
//
// Gutendex: catalog/search API over ~78k public-domain books (CORS-enabled JSON,
// real pagination). Book texts live on www.gutenberg.org (plain text / UTF-8),
// mirrored on gutenberg.pglaf.org. None of these hosts sit behind an interactive
// Cloudflare challenge, so every transport leg (direct, server proxy, CORS
// proxies) is viable — the race below picks the fastest.

export class NovelError extends Error {
  kind: "network" | "parse" | "http";
  constructor(message: string, kind: "network" | "parse" | "http" = "network") {
    super(message);
    this.name = "NovelError";
    this.kind = kind;
  }
}

const GUTENDEX = "https://gutendex.com";
const PG = "https://www.gutenberg.org";
const PG_MIRROR = "https://gutenberg.pglaf.org";

export type NovelListSort = "popular" | "title" | "author";

export interface NovelListItem {
  id: string; // numeric gutendex id as string
  cover: string;
  title: string;
  authors: string[];
  languages: string[];
  downloads: number;
  year?: string;
}

export interface NovelChapter {
  number: number; // 1-based index used in URLs
  title: string;
  paragraphs: string[];
}

export interface NovelDetail {
  id: string;
  title: string;
  cover: string;
  description: string;
  authors: string[];
  subjects: string[];
  bookshelves: string[];
  languages: string[];
  isPublicDomain: boolean;
  downloads: number;
  textUrl: string;
  webUrl: string;
}

// ---------- fetch plumbing ----------

const TIMEOUT = 10000;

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

function proxied(url: string): string[] {
  const enc = encodeURIComponent(url);
  return [
    `/api/novel?u=${enc}`, // same-origin server proxy
    url, // direct (gutendex is CORS-enabled; gutenberg.org varies)
    `https://api.allorigins.win/raw?url=${enc}`,
    `https://api.allorigins.win/get?url=${enc}`,
    `https://api.codetabs.com/v1/proxy?quest=${enc}`,
    `https://corsproxy.io/?url=${enc}`,
    `https://test.cors.workers.dev/?${url}`,
  ];
}

/** Race transport legs over a candidate URL list; first body accepted wins. */
async function race<T>(urls: string[], accept: (data: unknown, raw: string) => T | undefined): Promise<T> {
  const errs: string[] = [];
  let resolved = false;

  return new Promise<T>((resolve, reject) => {
    const done = (fn: () => void) => {
      if (resolved) return;
      resolved = true;
      fn();
    };

    for (const url of urls) {
      get(url)
        .then((raw) => {
          if (resolved) return;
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

    setTimeout(() => {
      done(() => reject(new NovelError(`Không tải được dữ liệu Project Gutenberg (${errs.length} kênh lỗi)`)));
    }, TIMEOUT + 4000);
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

function asStrList(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => asStr(x)).filter(Boolean) : [];
}

function mapBook(r: Record<string, unknown>): { item: NovelListItem; detail?: NovelDetail } | undefined {
  const id = asStr(r.id, asStr(r.book_id));
  if (!id) return undefined;
  const formats = isRecord(r.formats) ? r.formats : {};
  const cover = asStr(formats["image/jpeg"]);
  const authors = Array.isArray(r.authors)
    ? r.authors.filter(isRecord).map((a) => asStr(a.name)).filter(Boolean)
    : [];
  const languages = asStrList(r.languages);
  // older gutendex: copyright = "Public domain in the USA" (string); newer: boolean
  const isPublicDomain =
    typeof r.copyright === "boolean" ? !r.copyright : /public domain/i.test(asStr(r.copyright, "public domain"));
  const summaries = asStrList(r.summaries);
  const textUrl =
    asStr(formats["text/plain; charset=utf-8"]) ||
    asStr(formats["text/plain; charset=us-ascii"]) ||
    (Object.keys(formats).find((k) => k.startsWith("text/plain")) ? asStr(formats[Object.keys(formats).find((k) => k.startsWith("text/plain"))!]) : "");
  const item: NovelListItem = {
    id,
    cover,
    title: asStr(r.title, "Không rõ"),
    authors,
    languages,
    downloads: asNum(r.download_count),
  };
  const detail: NovelDetail = {
    id,
    title: item.title,
    cover,
    description: summaries[0] ?? "",
    authors,
    subjects: asStrList(r.subjects),
    bookshelves: asStrList(r.bookshelves),
    languages,
    isPublicDomain,
    downloads: item.downloads,
    textUrl,
    webUrl: `${PG}/ebooks/${id}`,
  };
  return { item, detail };
}

// ---------- public API ----------

/**
 * Search / browse the catalog. Gutendex orders results by downloads and pages
 * 32 at a time (`next`/`previous` links; `?page=N`). query="" browses the
 * catalog (most-downloaded first).
 */
export async function fetchNovelList(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ items: NovelListItem[]; page: number; hasMore: boolean; total: number; sort: NovelListSort }> {
  void signal;
  const q = query.trim();
  const param = q ? `search=${encodeURIComponent(q)}` : "";
  const res = await race<{ count: number; next: string | null; results: Record<string, unknown>[] }>(
    proxied(`${GUTENDEX}/books?${param}${param ? "&" : ""}page=${page}`),
    (data) => {
      if (!isRecord(data) || !Array.isArray(data.results)) return undefined;
      return { count: asNum(data.count), next: typeof data.next === "string" ? data.next : null, results: data.results };
    },
  );
  const items = res.results.map(mapBook).filter((x): x is NonNullable<typeof x> => !!x && x.detail?.isPublicDomain !== false).map((x) => x.item);
  return { items, page, hasMore: !!res.next, total: res.count, sort: "popular" };
}

export async function fetchNovelDetail(id: string): Promise<NovelDetail> {
  const res = await race<Record<string, unknown>>(proxied(`${GUTENDEX}/books/${encodeURIComponent(id)}`), (data) => {
    if (!isRecord(data) || !("formats" in data)) return undefined;
    return data;
  });
  const mapped = mapBook(res);
  if (!mapped?.detail) throw new NovelError("Không tìm thấy sách");
  return mapped.detail;
}

/** Full plain-text of a book (already stripped of the Gutenberg header/footer). */
export async function fetchBookText(id: string, hintUrl: string): Promise<string> {
  const urls: string[] = [];
  const push = (u: string) => {
    for (const leg of proxied(u)) if (!urls.includes(leg)) urls.push(leg);
  };
  if (hintUrl) push(hintUrl);
  // known good fallbacks on both content hosts
  push(`${PG}/cache/epub/${id}/pg${id}.txt`);
  push(`${PG_MIRROR}/cache/epub/${id}/pg${id}.txt`);
  push(`${PG}/files/${id}/${id}-0.txt`);

  return race<string>(urls, (data, raw) => {
    const text = typeof data === "string" ? data : raw;
    if (typeof text !== "string" || text.trim().length < 200) return undefined;
    if (/^\s*</.test(text) || /Just a moment|challenge-platform/i.test(text.slice(0, 500))) return undefined;
    return text;
  });
}

// ---------- text parsing ----------

const START_MARK = /\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i;
const END_MARK = /\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i;

export function stripGutenbergBoilerplate(text: string): string {
  let t = text.replace(/\r\n/g, "\n");
  const start = t.match(START_MARK);
  if (start && start.index !== undefined) t = t.slice(start.index + start[0].length);
  const end = t.search(END_MARK);
  if (end >= 0) t = t.slice(0, end);
  return t.trim();
}

const CHAPTER_HEAD =
  /^\s{0,8}(chapter|chap\.|book|part|section|letter|canto|act|scene)\s*([0-9]+|[ivxlcdm]+|[a-z]+)?\.?\s*$/i;
const ROMAN_HEAD = /^\s{0,8}[IVXLC]+\.\s*$/;

/**
 * Split a book into chapters by common heading patterns; fall back to fixed
 * blocks of paragraphs so every book gets navigable sections.
 */
export function splitBookIntoChapters(text: string): NovelChapter[] {
  const body = stripGutenbergBoilerplate(text);
  const paras = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  const marks: { para: number; title: string }[] = [];
  for (let i = 0; i < paras.length; i++) {
    const line = paras[i];
    if (line.length > 60 || line.includes("\n")) continue;
    const t = line.trim();
    if (CHAPTER_HEAD.test(t) || ROMAN_HEAD.test(t)) marks.push({ para: i, title: t.replace(/\s+/g, " ") });
  }

  if (marks.length >= 3 && marks[0].para > 0) {
    // keep any front-matter paragraphs as section 1
    const out: NovelChapter[] = [];
    let n = 1;
    out.push({ number: n++, title: "Phần mở đầu", paragraphs: paras.slice(0, marks[0].para) });
    for (let m = 0; m < marks.length; m++) {
      const from = marks[m].para + 1;
      const to = m + 1 < marks.length ? marks[m + 1].para : paras.length;
      out.push({ number: n++, title: marks[m].title, paragraphs: paras.slice(from, to) });
    }
    return out.filter((c) => c.paragraphs.length > 0);
  }

  // fallback: fixed blocks
  const SIZE = 40;
  const out: NovelChapter[] = [];
  for (let i = 0, n = 1; i < paras.length; i += SIZE, n++) {
    out.push({ number: n, title: `Phần ${n}`, paragraphs: paras.slice(i, i + SIZE) });
  }
  return out;
}

// ---------- Vietnamese translation (Google gtx) ----------

const GTX = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&ie=UTF-8&oe=UTF-8&q=";
const CHUNK = 1800;

function splitChunks(paras: string[]): string[] {
  const chunks: string[] = [];
  let cur = "";
  for (const p of paras) {
    if (cur.length + p.length + 1 > CHUNK && cur) {
      chunks.push(cur);
      cur = p;
    } else {
      cur = cur ? `${cur}\n${p}` : p;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

/**
 * Translate a chapter's text to Vietnamese. Chunked against the gtx endpoint;
 * failed chunks keep their original text and a fully-failed run throws.
 * Progress via onProgress(0..1). Result cached in localStorage.
 */
export async function translateChapter(
  novelId: string,
  name: string,
  content: string,
  onProgress?: (p: number) => void,
): Promise<string> {
  const cacheKey = `pg:vi:${novelId}:${name}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as { body?: string };
      if (parsed?.body) {
        onProgress?.(1);
        return parsed.body;
      }
    }
  } catch {
    /* ignore */
  }

  const paras = content.split(/\n+/).filter((p) => p.trim());
  const chunks = splitChunks(paras);
  const out: string[] = [];
  let failed = 0;

  for (let i = 0; i < chunks.length; i++) {
    try {
      const res = await fetch(GTX + encodeURIComponent(chunks[i]).slice(0, 3800));
      const data = (await res.json()) as unknown;
      const segs = Array.isArray(data) && Array.isArray(data[0]) ? (data[0] as unknown[]) : [];
      const vi = segs
        .map((s) => (Array.isArray(s) ? asStr(s[0]) : ""))
        .filter(Boolean)
        .join("");
      out.push(vi || chunks[i]);
    } catch {
      failed++;
      out.push(chunks[i]);
    }
    onProgress?.((i + 1) / chunks.length);
    if (i < chunks.length - 1) await new Promise((r) => setTimeout(r, 120));
  }

  if (failed === chunks.length && chunks.length > 0) {
    throw new NovelError("Dịch thất bại — hiển thị bản gốc", "network");
  }
  const body = out.join("\n");
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ name, body }));
  } catch {
    /* ignore */
  }
  return body;
}
