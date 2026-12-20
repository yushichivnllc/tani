import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { readJsonResponse } from '../lib/http.ts';

// Exercise the actual API adapter with a mocked fetch, without live provider calls.
const source = fs.readFileSync(new URL('../lib/api.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
let fetchHandler = async () => { throw new Error('Unexpected fetch'); };
const exports = {};
const context = vm.createContext({ exports, require: name => { if (name === '@/lib/http') return { readJsonResponse }; throw new Error(name); }, fetch: (...args) => fetchHandler(...args), URL, URLSearchParams, encodeURIComponent });
vm.runInContext(compiled, context);

test('maps Nguồn C list data and pagination', () => {
  const movie = exports.normalizeMovie({ name: 'Tiên Nghịch', slug: 'tien-nghich', original_name: 'Renegade Immortal', description: 'Mô tả', year: '2023', language: 'Vietsub', current_episode: 'Tập 172', thumb_url: 'https://img.nguonc.com/test.jpg', casts: 'A, B' });
  assert.equal(movie.origin_name, 'Renegade Immortal');
  assert.equal(movie.episode_current, 'Tập 172');
  assert.equal(movie.year, 2023);
  assert.equal(movie.lang, 'Vietsub');
  assert.equal(movie.content, 'Mô tả');
  assert.equal(movie.poster_url, 'https://img.nguonc.com/test.jpg');
  assert.deepEqual(Array.from(movie.actor), ['A', 'B']);
  const pag = exports.getPagination({ paginate: { current_page: 2, total_page: 3, total_items: 25, items_per_page: 10 } });
  assert.equal(pag.currentPage, 2);
  assert.equal(pag.totalPages, 3);
  assert.equal(pag.totalItemsPerPage, 10);
});

test('fetches details and maps embed-only episodes and categories', async () => {
  let requested;
  fetchHandler = async url => { requested = url; return new Response(JSON.stringify({ status: 'success', movie: { name: 'Tiên Nghịch', slug: 'tien-nghich', original_name: 'Renegade Immortal', category: { 2: { group: { name: 'Thể loại' }, list: [{ name: 'Hoạt hình' }] }, 4: { group: { name: 'Quốc gia' }, list: [{ name: 'Trung Quốc' }] } }, episodes: [{ server_name: 'Vietsub #1', items: [{ name: '1', slug: 'tap-1', embed: 'https://embed1.streamc.xyz/embed.php?hash=abc' }, { name: '2', embed: 'javascript:alert(1)' }] }] } })); };
  const details = await exports.fetchMovieDetails('tien-nghich');
  assert.equal(requested, 'https://phim.nguonc.com/api/film/tien-nghich');
  assert.equal(details.episodes.length, 1);
  assert.equal(details.episodes[0].server_data.length, 1);
  assert.equal(details.episodes[0].server_data[0].link_embed, 'https://embed1.streamc.xyz/embed.php?hash=abc');
  assert.equal(details.episodes[0].server_data[0].link_m3u8, undefined);
  assert.equal(details.movie.category[0].name, 'Hoạt hình');
  assert.equal(details.movie.country[0].name, 'Trung Quốc');
});

test('search uses Nguồn C with URL-encoded keywords', async () => {
  let requested;
  fetchHandler = async url => { requested = url; return new Response('{"status":"success","items":[]}'); };
  await exports.searchMovies('Tiên Nghịch', 2);
  const url = new URL(requested);
  assert.equal(url.origin, 'https://phim.nguonc.com');
  assert.equal(url.pathname, '/api/films/search');
  assert.equal(url.searchParams.get('keyword'), 'Tiên Nghịch');
  assert.equal(url.searchParams.get('page'), '2');
});

test('uses published M3U8 links first without treating player HTML as HLS', async () => {
  fetchHandler = async () => new Response(JSON.stringify({ status: 'success', movie: {
    name: 'Test', slug: 'test', episodes: [{ server_name: 'Test', items: [
      { name: '1', m3u8: 'https://media.example.com/a.m3u8?token=ok', embed: 'https://embed.example.com/player' },
      { name: '2', link_m3u8: 'https://media.example.com/b.m3u8' },
      { name: '3', embed: 'https://media.example.com/c.m3u8?expires=100' },
      { name: '4', file: 'https://media.example.com/not-video.html', embed: 'https://embed.example.com/player' },
    ] }],
  } }));
  const details = await exports.fetchMovieDetails('test');
  const episodes = details.episodes[0].server_data;
  assert.equal(episodes[0].link_m3u8, 'https://media.example.com/a.m3u8?token=ok');
  assert.equal(episodes[1].link_m3u8, 'https://media.example.com/b.m3u8');
  assert.equal(episodes[2].link_m3u8, 'https://media.example.com/c.m3u8?expires=100');
  assert.equal(episodes[2].link_embed, undefined);
  assert.equal(episodes[3].link_m3u8, undefined);
  assert.equal(episodes[3].link_embed, 'https://embed.example.com/player');
});
