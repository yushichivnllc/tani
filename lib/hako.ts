// ln.hako.vn (Cổng Light Novel) — client-side data layer.
// Hako is Cloudflare-protected and sends no CORS headers, so every fetch runs
// through a transport chain: direct first (works when CORS allows), then a set
// of public CORS proxies. docln.sbs is hako's own official mirror (linked from
// its footer) and is tried as a second base.

export const HAKO_ORIGIN = 'https://ln.hako.vn';
const MIRROR_ORIGIN = 'https://docln.sbs';

const PROXY_WRAPS: Array<(url: string) => string> = [
  (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
  (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
  (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  (u) => `https://api.cors.lol/?url=${encodeURIComponent(u)}`,
];

const MARKER_RE = /volume-list|series-name|chapter-content|chapter-c-protected|list-chapters|sect-title|hako|light novel/i;

export class HakoError extends Error {}

/** Fetch raw HTML of a hako path (or absolute URL), trying every transport. */
export async function hakoHtml(pathOrUrl: string): Promise<{ html: string; source: string }> {
  const target = pathOrUrl.startsWith('http') ? pathOrUrl : `${HAKO_ORIGIN}${pathOrUrl}`;
  const targetPath = target.replace(/^https?:\/\/[^/]+/, '');
  const attempts: string[] = [];
  for (const base of [HAKO_ORIGIN, MIRROR_ORIGIN]) {
    const full = `${base}${targetPath}`;
    attempts.push(full);
    for (const wrap of PROXY_WRAPS) attempts.push(wrap(full));
  }

  let lastError = '';
  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt, {
        signal: AbortSignal.timeout(12000),
        headers: { Accept: 'text/html,application/xhtml+xml' },
      });
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const text = await res.text();
      if (text.includes('<') && MARKER_RE.test(text)) {
        // The mirror serves the same pages; pick the origin the links resolve
        // against (proxied attempts carry the base host inside the query).
        const source = attempt.includes('docln.sbs') ? MIRROR_ORIGIN : HAKO_ORIGIN;
        return { html: text, source };
      }
      lastError = 'Nội dung không hợp lệ';
    } catch (e) {
      lastError = e instanceof Error ? e.message : 'network error';
    }
  }
  throw new HakoError(`Không tải được dữ liệu từ ln.hako.vn (${lastError})`);
}

/** "Mở trên Hako" links always point at the canonical origin. */
export function toHakoUrl(href: string, source = HAKO_ORIGIN): string {
  try {
    const u = new URL(href, source);
    return `${HAKO_ORIGIN}${u.pathname}${u.search}`;
  } catch {
    return `${HAKO_ORIGIN}/`;
  }
}

// ---------------------------------------------------------------------------
// xor_shuffle decoder — hako protects some chapter bodies with
// #chapter-c-protected[data-s="xor_shuffle"][data-c][data-k].
// data-c is a JSON list of parts; each part = 4-char ordinal + base64 payload,
// XORed byte-by-byte with the repeating UTF-8 key. Parts are ordered by their
// numeric prefix (not lexically), the key index restarts per part.
// ---------------------------------------------------------------------------

function decodeEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export function xorShuffleDecode(encodedParts: string, key: string): string {
  if (!encodedParts || !key) return '';
  let parts: unknown;
  for (const raw of [encodedParts, decodeEntities(encodedParts)]) {
    try {
      parts = JSON.parse(raw);
      break;
    } catch {
      /* try next */
    }
  }
  if (!Array.isArray(parts)) return '';

  const ordered = [...(parts as string[])].sort(
    (a, b) => parseInt(String(a).slice(0, 4), 10) - parseInt(String(b).slice(0, 4), 10),
  );
  const keyBytes = new TextEncoder().encode(key);
  if (!keyBytes.length) return '';

  const chunks: string[] = [];
  for (const part of ordered) {
    try {
      const data = atob(String(part).slice(4));
      const plain = new Uint8Array(data.length);
      for (let i = 0; i < data.length; i++) {
        plain[i] = data.charCodeAt(i) ^ keyBytes[i % keyBytes.length];
      }
      chunks.push(new TextDecoder('utf-8').decode(plain));
    } catch {
      continue;
    }
  }
  const result = chunks.join('');
  if (!result) return '';
  const broken = (result.match(/\uFFFD/g) || []).length;
  if (broken > result.length * 0.01) return '';
  return result;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SeriesCard {
  url: string;
  title: string;
  cover?: string;
}

export interface ChapterItem {
  url: string;
  name: string;
}

export interface VolumeInfo {
  name: string;
  chapters: ChapterItem[];
}

export interface NovelDetail {
  url: string;
  title: string;
  cover?: string;
  author?: string;
  genres: string[];
  summaryHtml: string;
  volumes: VolumeInfo[];
}

export interface ChapterContent {
  title: string;
  contentHtml: string;
  seriesUrl: string;
}

// ---------------------------------------------------------------------------
// Parsing (DOMParser — runs in the browser)
// ---------------------------------------------------------------------------

const SERIES_PATH_RE = /^\/(truyen|ai-dich|sang-tac)\/\d+-[^/]+$/;
const CHAPTER_PATH_RE = /\/c\d+-[^/]+$/;

function doc(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

function textOf(el: Element | null | undefined): string {
  return (el?.textContent || '').replace(/\s+/g, ' ').trim();
}

function firstImgCover(root: Element, source: string): string | undefined {
  let node: Element | null = root.querySelector('img');
  if (!node) {
    let p: Element | null = root;
    for (let i = 0; i < 4 && p && !node; i++) {
      p = p.parentElement;
      if (p) node = p.querySelector('img');
    }
  }
  const src = node?.getAttribute('src') || node?.getAttribute('data-src') || '';
  return src ? new URL(src, source).href : undefined;
}

/** Heuristic card scan — works on any hako list markup. */
export function parseSeriesList(html: string, source: string): SeriesCard[] {
  const d = doc(html);
  const map = new Map<string, SeriesCard>();
  for (const a of Array.from(d.querySelectorAll('a[href]'))) {
    const href = a.getAttribute('href') || '';
    let u: URL;
    try {
      u = new URL(href, source);
    } catch {
      continue;
    }
    if (u.origin !== HAKO_ORIGIN && u.origin !== MIRROR_ORIGIN) continue;
    if (!SERIES_PATH_RE.test(u.pathname)) continue;
    const key = u.pathname;
    const imgAlt = a.querySelector('img')?.getAttribute('alt') || '';
    const title =
      (a.getAttribute('title') || '').replace(/^Bìa\s+/i, '').trim() ||
      imgAlt.replace(/^Bìa\s+/i, '').trim() ||
      textOf(a);
    const cover = firstImgCover(a, source);
    const prev = map.get(key);
    if (prev) {
      if (!prev.title && title) prev.title = title;
      if (!prev.cover && cover) prev.cover = cover;
    } else {
      map.set(key, { url: toHakoUrl(u.pathname, source), title, cover });
    }
  }
  return Array.from(map.values()).filter((c) => c.title);
}

/** Series detail page — exact selectors used by the hako2epub scraper. */
export function parseSeriesDetail(html: string, source: string, url: string): NovelDetail {
  const d = doc(html);
  const title =
    textOf(d.querySelector('span.series-name')) ||
    (d.querySelector('meta[property="og:title"]') as HTMLMetaElement | null)?.content?.trim() ||
    'Không rõ tên truyện';

  // Cover: div.series-cover > div.img-in-ratio style="background-image:url(...)"
  let cover =
    (d.querySelector('meta[property="og:image"]') as HTMLMetaElement | null)?.content?.trim() ||
    undefined;
  const ratioDiv = d.querySelector('div.series-cover div.img-in-ratio');
  const styleUrl = ratioDiv?.getAttribute('style')?.match(/url\(['"]?(.*?)['"]?\)/)?.[1];
  if (styleUrl) cover = new URL(styleUrl, source).href;

  // Author + genres from the info panel
  let author: string | undefined;
  for (const item of Array.from(d.querySelectorAll('div.series-information div.info-item, div.info-item'))) {
    const t = textOf(item);
    if (/tác giả/i.test(t)) {
      author = textOf(item.querySelector('a')) || t.replace(/tác giả\s*/i, '') || undefined;
      break;
    }
  }
  const genres: string[] = [];
  for (const fact of Array.from(d.querySelectorAll('div.fact-item'))) {
    for (const a of Array.from(fact.querySelectorAll('a'))) {
      const g = textOf(a);
      if (g && !genres.includes(g)) genres.push(g);
    }
  }

  const summaryEl = d.querySelector('div.summary-content');
  const summaryHtml = summaryEl ? sanitizeHtml(summaryEl.innerHTML, source) : '';

  // Volumes: section.volume-list — name via span.sect-title, chapters via c-links
  const volumes: VolumeInfo[] = [];
  for (const section of Array.from(d.querySelectorAll('section.volume-list'))) {
    const name = textOf(section.querySelector('span.sect-title')) || 'Tập';
    const chapters: ChapterItem[] = [];
    const seen = new Set<string>();
    for (const a of Array.from(section.querySelectorAll('a[href]'))) {
      const href = a.getAttribute('href') || '';
      let u: URL;
      try {
        u = new URL(href, source);
      } catch {
        continue;
      }
      if (!CHAPTER_PATH_RE.test(u.pathname)) continue;
      const cname = textOf(a);
      if (!cname || seen.has(u.pathname)) continue;
      seen.add(u.pathname);
      chapters.push({ url: toHakoUrl(u.pathname, source), name: cname });
    }
    volumes.push({ name, chapters });
  }

  return { url: toHakoUrl(url, source), title, cover, author, genres, summaryHtml, volumes };
}

/** Chapter page — plain #chapter-content or xor_shuffle-protected payload. */
export function parseChapter(html: string, source: string, url: string): ChapterContent {
  const d = doc(html);

  const title =
    textOf(d.querySelector('div.title-top h4')) ||
    textOf(d.querySelector('h4')) ||
    textOf(d.querySelector('h1')) ||
    'Chương';

  let contentHtml = '';
  const protectedDiv = d.querySelector('div#chapter-c-protected');
  if (protectedDiv && protectedDiv.getAttribute('data-s') === 'xor_shuffle') {
    const decoded = xorShuffleDecode(
      protectedDiv.getAttribute('data-c') || '',
      protectedDiv.getAttribute('data-k') || '',
    );
    if (decoded) {
      const dd = doc(decoded);
      const inner = dd.querySelector('div#chapter-content');
      contentHtml = sanitizeHtml((inner || dd.body).innerHTML, source);
    }
  }
  if (!contentHtml) {
    const plain = d.querySelector('div#chapter-content');
    if (plain) contentHtml = sanitizeHtml(plain.innerHTML, source);
  }
  if (!contentHtml) {
    throw new HakoError('Không tìm thấy nội dung chương');
  }

  return { title, contentHtml, seriesUrl: url };
}

/** Strip scripts/junk and resolve relative links before injecting HTML. */
export function sanitizeHtml(html: string, source: string): string {
  const d = doc(`<body>${html}</body>`);
  for (const el of Array.from(d.querySelectorAll('script,style,iframe,object,embed,link,meta,form'))) {
    el.remove();
  }
  for (const el of Array.from(d.querySelectorAll('p[target="__blank"]'))) {
    el.remove();
  }
  for (const el of Array.from(d.querySelectorAll('*'))) {
    for (const attr of Array.from(el.attributes)) {
      const n = attr.name.toLowerCase();
      const v = attr.value || '';
      if (n.startsWith('on') || ((n === 'href' || n === 'src') && /javascript:/i.test(v))) {
        el.removeAttribute(attr.name);
      }
    }
    const src = el.getAttribute('src');
    if (src && el.tagName === 'IMG') {
      try {
        el.setAttribute('src', new URL(src, source).href);
      } catch {
        /* keep as-is */
      }
    }
  }
  return d.body.innerHTML;
}

// ---------------------------------------------------------------------------
// High-level fetchers
// ---------------------------------------------------------------------------

export async function fetchSeriesList(path: string): Promise<SeriesCard[]> {
  const { html, source } = await hakoHtml(path);
  return parseSeriesList(html, source);
}

export async function fetchSeriesDetail(url: string): Promise<NovelDetail> {
  const { html, source } = await hakoHtml(url);
  return parseSeriesDetail(html, source, url);
}

export async function fetchChapter(url: string): Promise<ChapterContent> {
  const { html, source } = await hakoHtml(url);
  return parseChapter(html, source, url);
}

export const HAKO_LISTS: Array<{ id: string; label: string; path: string }> = [
  { id: 'topthang', label: 'Top tháng', path: '/danh-sach?truyendich=1&sapxep=topthang' },
  { id: 'top', label: 'Toàn thời gian', path: '/danh-sach?truyendich=1&sapxep=top' },
  { id: 'truyen', label: 'Truyện dịch', path: '/truyen' },
  { id: 'ai-dich', label: 'AI dịch', path: '/ai-dich' },
  { id: 'sang-tac', label: 'Sáng tác', path: '/sang-tac' },
];
