// Standard Ebooks data layer (https://standardebooks.org).
//
// Every Standard Ebooks edition is a public GitHub repo under the
// `standardebooks` org (e.g. `jane-austen_pride-and-prejudice`), so the catalog
// and full texts are reachable through the GitHub API (CORS-enabled) and
// raw.githubusercontent.com (CORS-enabled) — from the user's browser AND from
// the same-origin server proxy. Structure of each repo (verified):
//   images/cover.jpg                  — cover art
//   src/epub/content.opf              — metadata (title/creator/description/subjects)
//   src/epub/toc.xhtml                — table of contents (chapter files + titles)
//   src/epub/text/chapter-N.xhtml     — chapter bodies (XHTML)

export class NovelError extends Error {
  kind: "network" | "parse" | "http";
  constructor(message: string, kind: "network" | "parse" | "http" = "network") {
    super(message);
    this.name = "NovelError";
    this.kind = kind;
  }
}

const GH_API = "https://api.github.com";
const GH_RAW = "https://raw.githubusercontent.com";
const SE_WEB = "https://standardebooks.org";

export type NovelListSort = "updated" | "title" | "author";

export interface NovelListItem {
  id: string; // repo name, e.g. "jane-austen_pride-and-prejudice"
  cover: string;
  title: string;
  authors: string[];
  languages: string[];
  stars: number;
  updatedAt: string; // ISO date of the last repo update
}

export interface NovelChapter {
  number: number; // 1-based index used in URLs
  title: string;
  file: string; // path inside the repo, e.g. "src/epub/text/chapter-1.xhtml"
}

export interface NovelDetail {
  id: string;
  title: string;
  cover: string;
  description: string;
  authors: string[];
  subjects: string[];
  languages: string[];
  wordCount: number;
  stars: number;
  chapters: NovelChapter[];
  webUrl: string; // standardebooks.org page
  ghUrl: string; // github.com repo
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
    `/api/novel?u=${enc}`, // same-origin server proxy (works in sandbox for api.github.com)
    url, // direct (GitHub API + raw.githubusercontent are CORS-enabled)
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
      done(() => reject(new NovelError(`Không tải được dữ liệu Standard Ebooks (${errs.length} kênh lỗi)`)));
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

function asStrList(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => asStr(x)).filter(Boolean) : [];
}

function decodeHtml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function stripTags(s: string): string {
  return decodeHtml(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

// ---------- repo mapping ----------

const BOOK_REPO = /^[a-z0-9-]+_[a-z0-9-]+$/;

function isBookRepo(r: Record<string, unknown>): boolean {
  const name = asStr(r.name);
  return BOOK_REPO.test(name) && /Standard Ebooks edition/i.test(asStr(r.description));
}

function repoTitleAuthor(r: Record<string, unknown>): { title: string; authors: string[] } {
  const desc = asStr(r.description);
  const m = desc.match(/edition of ([\s\S]*), by ([\s\S]*)$/);
  if (m) return { title: m[1].trim(), authors: [m[2].trim()] };
  // fallback: prettify the repo name
  const name = asStr(r.name);
  const [authorSlug = "", ...rest] = name.split("_");
  const pretty = (s: string) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return { title: pretty(rest.join(" ") || name), authors: [pretty(authorSlug)] };
}

function coverUrl(repo: string): string {
  return `${GH_RAW}/standardebooks/${repo}/master/images/cover.jpg`;
}

function mapRepo(r: Record<string, unknown>): NovelListItem | undefined {
  if (!isBookRepo(r)) return undefined;
  const { title, authors } = repoTitleAuthor(r);
  return {
    id: asStr(r.name),
    cover: coverUrl(asStr(r.name)),
    title,
    authors,
    languages: ["en"],
    stars: asNum(r.stargazers_count),
    updatedAt: asStr(r.updated_at, asStr(r.pushed_at)),
  };
}

// ---------- catalog (GitHub search API) ----------

async function ghList(query: string, page: number): Promise<{ items: NovelListItem[]; hasMore: boolean; total: number }> {
  const q = query.trim();
  const search = q ? `org:standardebooks ${q} in:name,description` : "org:standardebooks";
  const url = `${GH_API}/search/repositories?q=${encodeURIComponent(search)}&sort=updated&order=desc&per_page=30&page=${page}`;
  const res = await race<{ total_count?: number; items?: Record<string, unknown>[]; incomplete_results?: boolean }>(
    proxied(url),
    (data) => {
      if (!isRecord(data) || !Array.isArray(data.items)) return undefined;
      return { total_count: asNum(data.total_count), items: data.items };
    },
  );
  const items = (res.items ?? []).map(mapRepo).filter((x): x is NovelListItem => !!x);
  if (items.length === 0) throw new NovelError("Không có kết quả trên Standard Ebooks");
  const total = res.total_count ?? items.length;
  return { items, hasMore: page * 30 < total, total };
}

// ---------- file reading (raw.githubusercontent + GitHub contents API) ----------

function b64ToText(b64: string): string {
  try {
    const bin = atob(b64.replace(/\s/g, ""));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    return "";
  }
}

/** Fetch one text file from a repo — raw URL first, then the contents API (base64). */
async function fetchRepoFile(repo: string, path: string): Promise<string> {
  const rawUrl = `${GH_RAW}/standardebooks/${repo}/master/${path}`;
  const apiUrl = `${GH_API}/repos/standardebooks/${repo}/contents/${path}`;
  const urls = [...proxied(rawUrl), ...proxied(apiUrl)];
  return race<string>(urls, (data, raw) => {
    // contents API shape: { content: base64, encoding: "base64", ... }
    if (isRecord(data) && typeof data.content === "string" && asStr(data.encoding) === "base64") {
      const text = b64ToText(data.content);
      return text.trim() ? text : undefined;
    }
    const body = typeof data === "string" ? data : raw;
    if (typeof body === "string" && body.trim().length > 0 && !/^\s*\{/.test(body)) return body;
    return undefined;
  });
}

// ---------- metadata (OPF) + table of contents ----------

function xmlTextAll(xml: string, local: string): string[] {
  const doc = new DOMParser().parseFromString(xml, "text/html"); // tolerant of XHTML
  const out: string[] = [];
  for (const el of Array.from(doc.getElementsByTagName("*"))) {
    const tag = (el.localName || el.tagName || "").replace(/^.*:/, "").toLowerCase();
    if (tag !== local.toLowerCase()) continue;
    const t = (el.textContent ?? "").trim();
    if (t) out.push(t);
  }
  return out;
}

function firstText(xml: string, local: string, skip = ""): string {
  for (const t of xmlTextAll(xml, local)) if (t !== skip) return t;
  return "";
}

async function fetchOpf(repo: string): Promise<string> {
  return raceFirst([
    fetchRepoFile(repo, "src/epub/content.opf"),
    fetchRepoFile(repo, "src/epub/metadata.opf"),
  ]);
}

function parseChaptersFromToc(tocXml: string): NovelChapter[] {
  const doc = new DOMParser().parseFromString(tocXml, "text/html");
  const out: NovelChapter[] = [];
  const seen = new Set<string>();
  for (const a of Array.from(doc.querySelectorAll("nav a[href], ol a[href]"))) {
    const href = a.getAttribute("href") ?? "";
    if (!href.includes("text/") && !href.endsWith(".xhtml")) continue;
    const file = href.replace(/^\.\//, "").replace(/^text\//, "src/epub/text/");
    if (seen.has(file)) continue;
    const title = (a.textContent ?? "").replace(/\s+/g, " ").trim();
    const lower = title.toLowerCase();
    if (!title || lower === "titlepage" || lower === "imprint" || lower === "colophon") continue;
    seen.add(file);
    out.push({ number: out.length + 1, title, file });
  }
  return out;
}

async function fetchChapters(repo: string): Promise<NovelChapter[]> {
  // TOC first (has real titles); fall back to the text/ directory listing.
  const fromToc = await raceFirst([
    fetchRepoFile(repo, "src/epub/toc.xhtml").then(parseChaptersFromToc),
    fetchRepoFile(repo, "src/epub/text/toc.xhtml").then(parseChaptersFromToc),
  ]).catch(() => [] as NovelChapter[]);
  if (fromToc.length > 0) return fromToc;

  const apiUrl = `${GH_API}/repos/standardebooks/${repo}/contents/src/epub/text`;
  const files = await race<{ name: string }[]>(proxied(apiUrl), (data) => {
    if (!Array.isArray(data)) return undefined;
    return data.filter(isRecord).map((f) => ({ name: asStr(f.name) }));
  });
  return files
    .filter((f) => f.name.endsWith(".xhtml"))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((f, i) => ({
      number: i + 1,
      title: f.name.replace(/\.xhtml$/, "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      file: `src/epub/text/${f.name}`,
    }));
}

// ---------- chapter body (XHTML -> paragraphs) ----------

const INLINE_EMPH = new Set(["em", "i", "cite", "abbr", "q", "dfn"]);
const SKIP_TAGS = new Set(["script", "style", "header", "footer", "nav", "aside", "img", "svg", "figure", "audio", "video"]);

function nodeToText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as Element;
  const tag = (el.localName || el.tagName || "").toLowerCase();
  if (tag === "br") return "\n";
  if (SKIP_TAGS.has(tag)) return "";
  const inner = Array.from(el.childNodes).map(nodeToText).join("");
  if (INLINE_EMPH.has(tag) && inner.trim()) return `_${inner}_`;
  return inner;
}

export function xhtmlToParagraphs(html: string): string[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  for (const sel of ["script", "style", "header", "footer", "nav", "aside"]) {
    doc.querySelectorAll(sel).forEach((e) => e.remove());
  }
  const body = doc.body ?? doc.documentElement;
  const paras: string[] = [];
  for (const el of Array.from(body.querySelectorAll("p, h3, h4"))) {
    const t = nodeToText(el).replace(/\n{2,}/g, "\n").trim();
    if (t) paras.push(t);
  }
  if (paras.length === 0) {
    const t = (body.textContent ?? "").replace(/\r/g, "").trim();
    if (t) paras.push(...t.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean));
  }
  return paras;
}

export async function fetchChapterParagraphs(repo: string, chapter: NovelChapter): Promise<string[]> {
  const xml = await fetchRepoFile(repo, chapter.file);
  const paras = xhtmlToParagraphs(xml);
  if (paras.length === 0) throw new NovelError("Chương trống hoặc không đọc được");
  return paras;
}

// ---------- public API ----------

/** Search / browse the Standard Ebooks catalog via the GitHub search API. */
export async function fetchNovelList(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ items: NovelListItem[]; page: number; hasMore: boolean; total: number; sort: NovelListSort }> {
  void signal;
  const out = await ghList(query, page);
  return { items: out.items, page, hasMore: out.hasMore, total: out.total, sort: "updated" };
}

/** Book detail: content.opf metadata + toc.xhtml chapter list. */
export async function fetchNovelDetail(id: string): Promise<NovelDetail> {
  const [opf, chapters] = await Promise.all([
    fetchOpf(id),
    fetchChapters(id),
  ]);

  const title = firstText(opf, "title") || id.split("_").slice(1).join(" ");
  const authors = xmlTextAll(opf, "creator").filter((a) => a !== "Standard Ebooks").slice(0, 4);
  const description = xmlTextAll(opf, "description")
    .map(stripTags)
    .filter((d) => d.length > 40)
    .join("\n\n")
    .slice(0, 1600);
  const subjects = xmlTextAll(opf, "subject").slice(0, 10);
  const wordCount = asNum(firstText(opf, "word-count")) || asNum(firstText(opf, "wordCount"));
  const webUrl = firstText(opf, "identifier") || `${SE_WEB}/ebooks/${id.replace("_", "/")}`;

  return {
    id,
    title,
    cover: coverUrl(id),
    description,
    authors,
    subjects,
    languages: ["en"],
    wordCount,
    stars: 0,
    chapters,
    webUrl: webUrl.startsWith("http") ? webUrl : `${SE_WEB}/ebooks/${id.replace("_", "/")}`,
    ghUrl: `${GH_API.replace("api.", "")}/standardebooks/${id}`,
  };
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
  const cacheKey = `se:vi:${novelId}:${name}`;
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

/* ===== Book favorites (localStorage) ===== */
export type BookFav = { id: string; title: string; author: string; cover?: string; addedAt: number };
const BOOK_FAV_KEY = 'tanime_novel_favs';

export function loadBookFavs(): BookFav[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(BOOK_FAV_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((x): x is BookFav => !!x && typeof x.id === 'string' && typeof x.title === 'string');
  } catch {
    return [];
  }
}

export function saveBookFavs(favs: BookFav[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOOK_FAV_KEY, JSON.stringify(favs));
  } catch {
    /* ignore */
  }
}

export function toggleBookFav(book: { id: string; title: string; author?: string; cover?: string }): boolean {
  const list = loadBookFavs();
  const i = list.findIndex((f) => f.id === book.id);
  if (i >= 0) {
    list.splice(i, 1);
    saveBookFavs(list);
    return false;
  }
  list.unshift({ id: book.id, title: book.title, author: book.author || '', cover: book.cover, addedAt: Date.now() });
  saveBookFavs(list);
  return true;
}
