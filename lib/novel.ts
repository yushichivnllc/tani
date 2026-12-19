// Novel Archive (novelarchive.st) — client-side data layer + Vietnamese translation.
// The site exposes a JSON API used by its own SPA. Browsers may hit CORS, so every
// call goes through a transport chain: direct first, then public CORS proxies.

export const NA_ORIGIN = 'https://novelarchive.st';

const PROXY_ROUTES: Array<{ label: string; wrap: (url: string) => string }> = [
  { label: 'allorigins', wrap: (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}` },
  {
    label: 'allorigins-json',
    wrap: (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`,
  },
  { label: 'codetabs', wrap: (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}` },
  { label: 'corsproxy', wrap: (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}` },
  { label: 'corsfix', wrap: (u) => `https://proxy.corsfix.com/?${u}` },
  { label: 'workers', wrap: (u) => `https://test.cors.workers.dev/?${u}` },
  { label: 'cors.lol', wrap: (u) => `https://api.cors.lol/?url=${encodeURIComponent(u)}` },
];

/** Keep browse/search results SFW — filter these tags out of every listing. */
const NSFW_EXCLUDE = 'Smut,Adult,Erotica';

export class NovelError extends Error {}

interface Attempt {
  label: string;
  url: string;
  unwrap?: (data: unknown) => unknown;
}

function buildAttempts(target: string): Attempt[] {
  return [
    // same-origin server proxy (luôn hoạt động trên production)
    { label: 'server', url: `/api/novel?u=${encodeURIComponent(target)}` },
    // trực tiếp từ trình duyệt (nếu API cho phép CORS)
    { label: 'direct', url: target },
    // các CORS proxy công cộng — allorigins-json bọc JSON trong trường contents
    ...PROXY_ROUTES.map((p) => ({
      label: p.label,
      url: p.wrap(target),
      unwrap:
        p.label === 'allorigins-json'
          ? (data: unknown) =>
              JSON.parse(String((data as { contents?: string } | null)?.contents ?? ''))
          : undefined,
    })),
  ];
}

async function tryAttempt(a: Attempt): Promise<unknown> {
  const res = await fetch(a.url, {
    signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json, text/plain, */*' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new Error('không phải JSON');
  }
  if (a.unwrap) data = a.unwrap(data);
  if (data && typeof data === 'object' && ('novel' in data || 'novels' in data)) return data;
  throw new Error('phản hồi không hợp lệ');
}

/**
 * Tải JSON từ API novelarchive.st: mở nhiều kênh song song theo đợt
 * (server → direct + allorigins, rồi các proxy còn lại), kênh nào trả dữ liệu
 * hợp lệ trước thì dùng. Lỗi gom lại của từng kênh để hiển thị cho người dùng.
 */
function naFetch(path: string): Promise<unknown> {
  const target = path.startsWith('http') ? path : `${NA_ORIGIN}${path}`;
  const attempts = buildAttempts(target);
  const waves = [[0, 1, 2], [3, 4, 5, 6], [7, 8, 9]];

  return new Promise((resolve, reject) => {
    const errors: string[] = [];
    let done = false;
    let pending = 0;
    let wavesLaunched = 0;

    const finish = (fn: () => void) => {
      if (!done) {
        done = true;
        fn();
      }
    };

    const runOne = (a: Attempt | undefined) => {
      if (!a) return;
      pending += 1;
      tryAttempt(a)
        .then((d) => finish(() => resolve(d)))
        .catch((e) => {
          errors.push(`${a.label}: ${e instanceof Error ? e.message : 'lỗi lạ'}`);
          pending -= 1;
          if (pending === 0 && wavesLaunched === waves.length) {
            finish(() =>
              reject(
                new NovelError(`Không tải được dữ liệu từ novelarchive.st (${errors.join('; ')})`),
              ),
            );
          }
        });
    };

    waves.forEach((idxs, wi) => {
      setTimeout(
        () => {
          if (done) return;
          wavesLaunched += 1;
          idxs.forEach((i) => runOne(attempts[i]));
          if (pending === 0 && wavesLaunched === waves.length) {
            finish(() =>
              reject(new NovelError('Không tải được dữ liệu từ novelarchive.st (không có kênh nào)')),
            );
          }
        },
        wi === 0 ? 0 : wi === 1 ? 2500 : 6000,
      );
    });
  });
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface NovelSummary {
  id: string;
  title: string;
  author: string;
  genres: string[];
  description: string;
  coverUrl: string;
  totalChapters: number;
  views: number;
  rating: number;
  ratingCount: number;
  status: 'ongoing' | 'completed';
  associatedNames: string[];
}

export interface ChapterInfo {
  number: number;
  name: string;
}

export interface NovelDetail extends NovelSummary {
  chapters: ChapterInfo[];
}

export interface ChapterContent {
  number: number;
  name: string;
  content: string;
  novelTitle: string;
  totalChapters: number;
}

export interface Pagination {
  page: number;
  perPage: number;
  total: number;
  hasNext: boolean;
}

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */

function absUrl(u: string): string {
  if (!u) return '';
  try {
    return new URL(u, NA_ORIGIN).href;
  } catch {
    return '';
  }
}

function normalizeSummary(raw: any): NovelSummary {
  return {
    id: String(raw.id || ''),
    title: String(raw.title || 'Không rõ tên'),
    author: String(raw.author || 'Unknown'),
    genres: String(raw.genres || '')
      .split(',')
      .map((g: string) => g.trim())
      .filter(Boolean),
    description: String(raw.description || ''),
    coverUrl: absUrl(raw.cover_url || raw.novel_image || raw.image_url || ''),
    totalChapters: parseInt(String(raw.total_chapters || '0'), 10) || 0,
    views: Number(raw.views_number ?? raw.views ?? 0) || 0,
    rating: Number(raw.rating ?? 0) || 0,
    ratingCount: Number(raw.rating_count ?? 0) || 0,
    status: raw.release_status === 'completed' || raw.ongoing === 'completed' ? 'completed' : 'ongoing',
    associatedNames: Array.isArray(raw.associated_names) ? raw.associated_names.map(String) : [],
  };
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

export interface ListQuery {
  search?: string;
  page?: number;
  sort?: 'recent' | 'popular';
  status?: 'all' | 'ongoing' | 'completed';
}

export async function fetchNovelList(
  q: ListQuery = {},
): Promise<{ novels: NovelSummary[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  params.set('limit', '24');
  params.set('page', String(q.page || 1));
  if (q.search) params.set('search', q.search);
  params.set('sort', q.sort || 'recent');
  params.set('status', q.status || 'all');
  params.set('genres_exclude', NSFW_EXCLUDE);

  const data: any = await naFetch(`/api/novels?${params.toString()}`);
  const novels: NovelSummary[] = (data.novels || []).map(normalizeSummary);
  const p = data.pagination || {};
  return {
    novels,
    pagination: {
      page: Number(p.page || q.page || 1),
      perPage: Number(p.per_page || 24),
      total: Number(p.total || novels.length),
      hasNext: Boolean(p.has_next),
    },
  };
}

export async function fetchNovelDetail(id: string): Promise<NovelDetail> {
  const data: any = await naFetch(`/api/novels/${encodeURIComponent(id)}`);
  const raw = data.novel || {};
  const summary = normalizeSummary(raw);
  const chapters: ChapterInfo[] = (Array.isArray(raw.chapter_names) ? raw.chapter_names : []).map(
    (name: string, i: number) => ({ number: i + 1, name: name || `Chương ${i + 1}` }),
  );
  return { ...summary, id: summary.id || id, chapters };
}

export async function fetchChapterContent(id: string, number: number): Promise<ChapterContent> {
  const data: any = await naFetch(
    `/api/novels/${encodeURIComponent(id)}/chapters/${number}`,
  );
  const ch = data.chapter || {};
  return {
    number: Number(ch.number || number),
    name: String(ch.name || `Chương ${number}`),
    content: String(ch.content || ''),
    novelTitle: String(data.novel?.title || ''),
    totalChapters: parseInt(String(data.novel?.total_chapters || '0'), 10) || 0,
  };
}

/* eslint-enable @typescript-eslint/no-explicit-any */

// ---------------------------------------------------------------------------
// Vietnamese translation (Google gtx endpoint, chunked + cached)
// ---------------------------------------------------------------------------

const CHUNK_SIZE = 1800;

function cacheKey(novelId: string, n: number): string {
  return `na:vi:${novelId}:${n}`;
}

function readCache(key: string): { name: string; body: string } | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, value: { name: string; body: string }): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota — bỏ qua, chỉ mất cache */
  }
}

async function gtxChunk(text: string): Promise<string> {
  const url =
    'https://translate.googleapis.com/translate_a/single' +
    `?client=gtx&sl=auto&tl=vi&dt=t&ie=UTF-8&oe=UTF-8&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const segments: unknown[][] = Array.isArray(data?.[0]) ? data[0] : [];
  const out = segments.map((s) => (Array.isArray(s) ? String(s[0] ?? '') : '')).join('');
  if (!out.trim()) throw new Error('Bản dịch rỗng');
  return out;
}

/** Split content into chunks of paragraphs, each ≤ CHUNK_SIZE chars. */
function chunkParagraphs(paragraphs: string[]): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const p of paragraphs) {
    if (current && current.length + p.length + 1 > CHUNK_SIZE) {
      chunks.push(current);
      current = p;
    } else {
      current = current ? `${current}\n${p}` : p;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export interface TranslationResult {
  name: string;
  body: string;
  fromCache: boolean;
}

/**
 * Dịch tên chương + nội dung sang tiếng Việt. Kết quả cache trong localStorage.
 * onProgress(done, total) gọi sau mỗi khối dịch xong.
 */
export async function translateChapter(
  novelId: string,
  number: number,
  name: string,
  content: string,
  onProgress?: (done: number, total: number) => void,
): Promise<TranslationResult> {
  const key = cacheKey(novelId, number);
  const cached = readCache(key);
  if (cached) {
    onProgress?.(1, 1);
    return { ...cached, fromCache: true };
  }

  const paragraphs = content.split('\n').map((p) => p.trim()).filter(Boolean);
  const chunks = chunkParagraphs(paragraphs);
  const total = chunks.length + 1; // +1 cho tên chương

  // Dịch tên chương (đơn lẻ)
  let viName = name;
  try {
    viName = await gtxChunk(name);
    onProgress?.(1, total);
  } catch {
    onProgress?.(1, total);
  }

  const done: string[] = [];
  let finished = 1;
  let failures = 0;
  for (const chunk of chunks) {
    try {
      done.push(await gtxChunk(chunk));
    } catch {
      done.push(chunk); // giữ nguyên khối lỗi
      failures += 1;
    }
    finished += 1;
    onProgress?.(finished, total);
    // nghỉ nhẹ giữa các request để tránh rate limit
    await new Promise((r) => setTimeout(r, 120));
  }

  if (failures === chunks.length && chunks.length > 0) {
    throw new Error('Dịch thất bại — hiển thị bản gốc');
  }

  const body = done.join('\n');
  writeCache(key, { name: viName, body });
  return { name: viName, body, fromCache: false };
}
