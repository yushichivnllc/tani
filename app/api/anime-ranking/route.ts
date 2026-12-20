import { parseAnimeStatsList, type RankingEntry } from '@/lib/anime-stats-parser';
import { NextResponse } from 'next/server';
import { animeStatsSnapshot } from '@/lib/data/anime-stats-snapshot';

const ORIGIN = 'https://anime-stats.net';
const LIST = `${ORIGIN}/anime/current-anime/list`;
const SOURCE = `${ORIGIN}/anime/current-anime/boards`;
let lastSuccessful: { entries: RankingEntry[]; updatedAt: string } | null = null;

/** The list and boards are two views of the same current-anime catalogue.
 * The list supplies explicit row numbers and separate score columns. */
export async function GET() {
  try {
    const response = await fetch(LIST, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Tani/1.0)', Accept: 'text/html' },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`Anime-Stats: ${response.status}`);
    const entries = parseAnimeStatsList(await response.text());
    lastSuccessful = { entries, updatedAt: new Date().toISOString() };
    return NextResponse.json({ ...lastSuccessful, source: SOURCE, freshness: 'live' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Anime ranking unavailable:', error);
    if (lastSuccessful) return NextResponse.json({ ...lastSuccessful, source: SOURCE, freshness: 'cached' }, { headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json({ entries: animeStatsSnapshot, source: SOURCE, freshness: 'snapshot', snapshotSeason: 'Thu 2026' }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
