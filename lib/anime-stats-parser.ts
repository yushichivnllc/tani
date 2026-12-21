import { load } from 'cheerio';

const ORIGIN = 'https://anime-stats.net';
export type RankingEntry = { number: number; title: string; url: string; mal: string | null; al: string | null; kitsu: string | null; image: string | null };

export function parseAnimeStatsList(html: string): RankingEntry[] {
  const $ = load(html);
  const entries: RankingEntry[] = [];
    const seen = new Set<string>();
    $('tr').each((_, row) => {
      const cells = $(row).find('td');
      if (cells.length < 5) return;
      const number = Number($(cells[0]).text().trim().replace(/[^0-9]/g, ''));
      const anchor = $(row).find('a[href*="/anime/show/"]').first();
      const href = anchor.attr('href');
      if (!href || !Number.isInteger(number) || number < 1 || number > 91) return;
      let url: URL;
      let title: string;
      try {
        url = new URL(href, ORIGIN);
        if (url.origin !== ORIGIN || !url.pathname.startsWith('/anime/show/')) return;
        title = decodeURIComponent(url.pathname.slice('/anime/show/'.length)).trim();
      } catch { return; }
      if (!title || seen.has(title)) return;
      seen.add(title);
      const score = (index: number) => {
        const value = $(cells[index]).text().trim();
        return /^(?:10(?:\.0+)?|[0-9](?:\.\d+)?)$/.test(value) && Number(value) > 0 ? value : null;
      };
      let image: string | null = null;
      // Rows may contain a YouTube icon before the real poster.
      $(row).find('img').each((_, element) => {
        if (image) return;
        for (const src of [$(element).attr('data-src'), $(element).attr('src')]) {
          try {
            if (!src) continue;
            const candidate = new URL(src, ORIGIN);
            if (candidate.protocol === 'https:' && candidate.hostname === 'img.anime-stats.net') { image = candidate.href; break; }
          } catch { /* Images are optional. */ }
        }
      });
      entries.push({ number, title, url: url.href, mal: score(2), al: score(3), kitsu: score(4), image });
    });
    entries.sort((a, b) => a.number - b.number);
  if (!entries.length || entries.some((entry, index) => entry.number !== index + 1)) throw new Error('Danh sách từ nguồn không đầy đủ hoặc không hợp lệ');
  return entries;
}
