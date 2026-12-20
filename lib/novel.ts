// Project Gutenberg data layer via the Gutendex API (https://gutendex.com).
//
// Gutendex is the primary catalog (rich JSON, download counts, summaries) but is
// intermittently slow or hanging. Every call therefore races an official
// gutenberg.org fallback in parallel — the search HTML page (results with
// covers/authors/downloads, paginated via ?start_index=) and the per-book RDF
// record — so the app keeps working when Gutendex does not. Book texts live on
// www.gutenberg.org (plain text) with the pglaf.org mirror as backup.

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

const TIMEOUT = 12000;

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
    }, TIMEOUT + 5000);
  });
}

/** First fulfilled promise wins; rejects only when every candidate rejects. */
function raceFirst<T>(candidates: Promise<T>[]): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let pending = candidates.length;
    const errs: string[] = [];
    if (pending === 0) {
      reject(new NovelError("Không có nguồn dữ liệu"));
      return;
    }
    for (const p of candidates) {
      p.then(resolve).catch((e) => {
        errs.push(e instanceof Error ? e.message : String(e));
        pending--;
        if (pending === 0) reject(new NovelError(errs.join(" / ") || "Tất cả nguồn đều lỗi"));
      });
    }
  });
}

// ---------- shape guards ----------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function asNum(v: unknown, d = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const n = Number(v.replace(/,/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return d;
}

function asStr(v: unknown, d = ""): string {
  return typeof v === "string" ? v : d;
}

/** Gutendex ids are numbers — coerce scalars to string. */
function toStr(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return "";
}

function asStrList(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => asStr(x)).filter(Boolean) : [];
}

function mapBook(r: Record<string, unknown>): { item: NovelListItem; detail?: NovelDetail } | undefined {
  const id = toStr(r.id) || toStr(r.book_id);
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
  const plainKey = Object.keys(formats).find((k) => k.startsWith("text/plain"));
  const textUrl = asStr(formats["text/plain; charset=utf-8"]) || (plainKey ? asStr(formats[plainKey]) : "");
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

// ---------- gutendex (primary catalog) ----------

async function gutendexList(query: string, page: number): Promise<{ items: NovelListItem[]; hasMore: boolean; total: number }> {
  const param = query ? `search=${encodeURIComponent(query)}` : "";
  const res = await race<{ count: number; next: string | null; results: Record<string, unknown>[] }>(
    proxied(`${GUTENDEX}/books?${param}${param ? "&" : ""}page=${page}`),
    (data) => {
      if (!isRecord(data) || !Array.isArray(data.results)) return undefined;
      return {
        count: asNum(data.count),
        next: typeof data.next === "string" ? data.next : null,
        results: data.results,
      };
    },
  );
  const items = res.results
    .map(mapBook)
    .filter((x): x is NonNullable<typeof x> => !!x && x.detail?.isPublicDomain !== false)
    .map((x) => x.item);
  return { items, hasMore: !!res.next, total: res.count };
}

async function gutendexDetail(id: string): Promise<NovelDetail> {
  const res = await race<Record<string, unknown>>(proxied(`${GUTENDEX}/books/${encodeURIComponent(id)}`), (data) => {
    if (!isRecord(data) || !("formats" in data)) return undefined;
    return data;
  });
  const mapped = mapBook(res);
  if (!mapped?.detail) throw new NovelError("Không tìm thấy sách");
  return mapped.detail;
}

// ---------- gutenberg.org fallbacks (official, always up) ----------

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/<[^>]+>/g, "")
    .trim();
}

/**
 * Parse the official search page (?query=…&start_index=…). Result anchors carry
 * a cover img, title/author spans and a "N downloads" line — stable markup for
 * many years.
 */
function parseSearchHtml(html: string, page: number): { items: NovelListItem[]; hasMore: boolean; total: number } {
  const items: NovelListItem[] = [];
  const anchorRe = /<a[^>]+href="\/ebooks\/(\d+)"[^>]*>([\s\S]{0,3000}?)<\/a>/g;
  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = anchorRe.exec(html)) !== null) {
    const id = m[1];
    const chunk = m[2];
    if (seen.has(id)) continue;
    if (!/downloads/i.test(chunk) || !/<img/i.test(chunk)) continue;
    seen.add(id);
    const coverM = chunk.match(/src="(https:\/\/[^"]*cover[^"]*)"/);
    const titleM = chunk.match(/class="title">([\s\S]*?)<\/span>/);
    const authorM = chunk.match(/class="author">([\s\S]*?)<\/span>/);
    const dlM = chunk.match(/([\d,]+)\s*downloads/i);
    items.push({
      id,
      cover: coverM ? coverM[1] : "",
      title: titleM ? decodeEntities(titleM[1]) : decodeEntities(chunk.replace(/<[^>]+>/g, " ").replace(/[\d,]+\s*downloads/i, "")),
      authors: authorM ? [decodeEntities(authorM[1])] : [],
      languages: [],
      downloads: dlM ? asNum(dlM[1]) : 0,
    });
  }
  // pagination: any start_index beyond this page means more results exist
  const start = (page - 1) * 25 + 1;
  let hasMore = false;
  const idxRe = /start_index=(\d+)/g;
  let im: RegExpExecArray | null;
  while ((im = idxRe.exec(html)) !== null) {
    if (Number(im[1]) > start) hasMore = true;
  }
  return { items, hasMore, total: (page - 1) * 25 + items.length + (hasMore ? 25 : 0) };
}

async function gutenbergSearchList(query: string, page: number): Promise<{ items: NovelListItem[]; hasMore: boolean; total: number }> {
  const q = query.trim() || "e"; // broad default for browse mode
  const start = (page - 1) * 25 + 1;
  const html = await race<string>(
    proxied(`${PG}/ebooks/search/?query=${encodeURIComponent(q)}&start_index=${start}`),
    (data, raw) => {
      const body = typeof data === "string" ? data : raw;
      if (typeof body === "string" && /\/ebooks\/\d+/.test(body) && /download/i.test(body)) return body;
      return undefined;
    },
  );
  const out = parseSearchHtml(html, page);
  if (out.items.length === 0) throw new NovelError("Không có kết quả trên gutenberg.org");
  return out;
}

/** Per-book RDF record (authoritative metadata; small and fast). */
async function rdfDetail(id: string): Promise<NovelDetail> {
  const urls = [...proxied(`${PG}/ebooks/${id}.rdf`), ...proxied(`${PG_MIRROR}/cache/epub/${id}/pg${id}.rdf`)];
  const xml = await race<string>(urls, (data, raw) => {
    const body = typeof data === "string" ? data : raw;
    if (typeof body === "string" && /rdf|RDF/.test(body.slice(0, 2000)) && body.length > 100) return body;
    return undefined;
  });

  if (typeof DOMParser === "undefined") throw new NovelError("Trình duyệt không hỗ trợ phân tích RDF");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) throw new NovelError("RDF không hợp lệ");

  const all = Array.from(doc.getElementsByTagName("*"));
  const byName = (n: string) => all.filter((el) => (el.localName || el.nodeName.replace(/^.*:/, "")) === n);
  const textOf = (n: string, skip = "") => {
    for (const el of byName(n)) {
      const t = (el.textContent ?? "").trim();
      if (t && t !== skip) return t;
    }
    return "";
  };
  const textsOf = (n: string, skip = "") =>
    byName(n)
      .map((el) => (el.textContent ?? "").trim())
      .filter((t) => t && t !== skip);

  const title = textOf("title", "Project Gutenberg") || `Sách #${id}`;
  const authors = textsOf("name", "Project Gutenberg").slice(0, 4);
  const description = textsOf("description").join("\n\n").slice(0, 2000);
  const subjects = textsOf("subject").slice(0, 12);
  const bookshelves = textsOf("bookshelf").slice(0, 6);
  const language = textOf("language") || "en";
  const rights = textOf("rights");
  const downloads = asNum(textOf("downloads"));

  let textUrl = "";
  let cover = "";
  for (const el of byName("file")) {
    const href = el.getAttribute("rdf:about") || el.getAttribute("about") || "";
    const fmt = Array.from(el.getElementsByTagName("*"))
      .map((x) => (x.textContent ?? "").trim())
      .find((t) => t.includes("/"));
    if (!href) continue;
    if (!textUrl && fmt && fmt.includes("text/plain")) textUrl = href;
    if (!cover && fmt && fmt.includes("image/jpeg")) cover = href;
    // also infer from the href itself
    if (!textUrl && /\.txt(\.|$)/.test(href)) textUrl = href;
    if (!cover && /cover.*\.jpe?g$/i.test(href)) cover = href;
  }
  if (!textUrl) textUrl = `${PG}/ebooks/${id}.txt.utf-8`;
  if (!cover) cover = `${PG}/cache/epub/${id}/pg${id}.cover.medium.jpg`;

  return {
    id,
    title,
    cover,
    description,
    authors,
    subjects,
    bookshelves,
    languages: [language.slice(0, 2)],
    isPublicDomain: /public domain/i.test(rights) || rights === "",
    downloads,
    textUrl,
    webUrl: `${PG}/ebooks/${id}`,
  };
}

// ---------- public API ----------

/**
 * Search / browse the catalog — Gutendex and the official gutenberg.org search
 * race in parallel; whichever answers first wins (Gutendex has richer data,
 * gutenberg.org keeps working when Gutendex hangs).
 */
export async function fetchNovelList(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ items: NovelListItem[]; page: number; hasMore: boolean; total: number; sort: NovelListSort }> {
  void signal;
  const out = await raceFirst([
    gutendexList(query.trim(), page),
    gutenbergSearchList(query, page),
  ]);
  return { items: out.items, page, hasMore: out.hasMore, total: out.total, sort: "popular" };
}

export async function fetchNovelDetail(id: string): Promise<NovelDetail> {
  return raceFirst([gutendexDetail(id), rdfDetail(id)]);
}

/** Full plain-text of a book (already stripped of the Gutenberg header/footer). */
export async function fetchBookText(id: string, hintUrl: string): Promise<string> {
  const urls: string[] = [];
  const push = (u: string) => {
    for (const leg of proxied(u)) if (!urls.includes(leg)) urls.push(leg);
  };
  if (hintUrl) push(hintUrl);
  push(`${PG}/ebooks/${id}.txt.utf-8`);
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
  const paras = body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const marks: { para: number; title: string }[] = [];
  for (let i = 0; i < paras.length; i++) {
    const line = paras[i];
    if (line.length > 60 || line.includes("\n")) continue;
    const t = line.trim();
    if (CHAPTER_HEAD.test(t) || ROMAN_HEAD.test(t)) marks.push({ para: i, title: t.replace(/\s+/g, " ") });
  }

  if (marks.length >= 3 && marks[0].para > 0) {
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

  const SIZE = 40;
  const out: NovelChapter[] = [];
  for (let i = 0, n = 1; i < paras.length; i += SIZE, n++) {
    out.push({ number: n, title: `Phần ${n}`, paragraphs: paras.slice(i, i + SIZE) });
  }
  return out;
}

// ---------- Vietnamese translation (Google gtx) ----------

const GTX = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=vi&dt=t&ie=UTF-8&oe=UTF-8&q=";
const CHUNK = 1500;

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
      const res = await fetch(GTX + encodeURIComponent(chunks[i]));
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
