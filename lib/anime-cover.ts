/** Resolve optional cover art separately from movie/playback availability.
 * AniList search results must match the full title to avoid displaying a different season. */
export const normalizeAnimeTitle = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

type CoverResult = { title?: { romaji?: string; english?: string; native?: string }; synonyms?: string[]; coverImage?: { large?: string; extraLarge?: string } };
export function exactCover(title: string, results: CoverResult[]): string | null {
  const target = normalizeAnimeTitle(title);
  if (!target) return null;
  const matches = results.filter(item => [item.title?.romaji, item.title?.english, item.title?.native, ...(item.synonyms || [])].some(value => typeof value === 'string' && normalizeAnimeTitle(value) === target));
  if (matches.length !== 1) return null;
  const value = matches[0].coverImage?.extraLarge || matches[0].coverImage?.large;
  try { const url = new URL(value || ''); return url.protocol === 'https:' && url.hostname === 's4.anilist.co' ? url.href : null; } catch { return null; }
}

const cached = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();
let queue: Promise<void> = Promise.resolve();
let lastRequest = 0;
export function findAnimeCover(title: string): Promise<string | null> {
  if (cached.has(title)) return Promise.resolve(cached.get(title)!);
  if (pending.has(title)) return pending.get(title)!;
  const promise = queue.then(async () => {
    const delay = Math.max(0, 800 - (Date.now() - lastRequest));
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    lastRequest = Date.now();
    try {
      const response = await fetch('https://graphql.anilist.co', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: 'query ($search: String) { Page(page: 1, perPage: 15) { media(search: $search, type: ANIME) { title { romaji english native } synonyms coverImage { large extraLarge } } } }', variables: { search: title } }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return null;
      const data = await response.json();
      const media = data?.data?.Page?.media;
      const cover = Array.isArray(media) ? exactCover(title, media) : null;
      if (cover) cached.set(title, cover);
      return cover;
    } catch { return null; }
  });
  queue = promise.then(() => undefined, () => undefined);
  pending.set(title, promise);
  void promise.finally(() => pending.delete(title));
  return promise;
}
