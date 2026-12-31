/**
 * Generates `public/api/anime-ranking` from the checked-in Anime-Stats snapshot.
 * The Capacitor WebView has no Next.js server, so this static JSON keeps the
 * /ranking route functional offline with `freshness: "snapshot"`.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.cwd();
const src = readFileSync(join(root, 'lib/data/anime-stats-snapshot.ts'), 'utf8');
const match = src.match(/const rows = `([\s\S]*?)`;/);
if (!match) throw new Error('anime-stats-snapshot.ts: `rows` template literal not found');

const entries = match[1].split('\n').map((line, index) => {
  const [title, mal, al, kitsu] = line.split('|');
  const sourceTitle = index === 28 ? title.replaceAll('"', '&quot;') : title;
  return {
    number: index + 1,
    title,
    url: `https://anime-stats.net/anime/show/${encodeURIComponent(sourceTitle)}`,
    mal: mal === '0' ? null : mal,
    al: al === '0' ? null : al,
    kitsu: kitsu === '0' ? null : kitsu,
    image: null,
  };
});

const payload = {
  entries,
  updatedAt: new Date(0).toISOString(),
  source: 'https://anime-stats.net/anime/current-anime/boards',
  freshness: 'snapshot',
  snapshotSeason: 'Thu 2026',
};

const outPath = join(root, 'public/api/anime-ranking');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Generated public/api/anime-ranking (${entries.length} entries)`);
