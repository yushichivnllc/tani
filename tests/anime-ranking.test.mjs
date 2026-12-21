import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAnimeStatsList } from '../lib/anime-stats-parser.ts';
import { animeStatsSnapshot } from '../lib/data/anime-stats-snapshot.ts';

test('bản lưu có 91 mục, đánh số liên tục và có nguồn', () => {
  assert.equal(animeStatsSnapshot.length, 91);
  assert.equal(new Set(animeStatsSnapshot.map(e => e.title)).size, 91);
  animeStatsSnapshot.forEach((item, index) => {
    assert.equal(item.number, index + 1);
    assert.match(item.url, /^https:\/\/anime-stats\.net\/anime\/show\//);
    for (const score of [item.mal, item.al, item.kitsu]) assert.ok(score === null || (+score > 0 && +score <= 10));
  });
  assert.equal(animeStatsSnapshot[0].title, '#Zombie Sagashitemasu');
  assert.equal(animeStatsSnapshot[90].title, 'Yuusanchi! from Yuu-hachi');
});

test('đọc các cột điểm và giải mã tiêu đề từ bảng nguồn', () => {
  const html = '<table><tr><td>1</td><td><a href="/anime/show/%23Zombie%20Sagashitemasu">Xem</a></td><td>6.59</td><td>5.8</td><td>0</td></tr></table>';
  const [entry] = parseAnimeStatsList(html);
  assert.equal(entry.title, '#Zombie Sagashitemasu');
  assert.equal(entry.mal, '6.59');
  assert.equal(entry.al, '5.8');
  assert.equal(entry.kitsu, null);
});

test('từ chối HTML lỗi hoặc bảng bị thiếu thứ tự', () => {
  assert.throws(() => parseAnimeStatsList('<!doctype html><title>Error</title>'));
  assert.throws(() => parseAnimeStatsList('<table><tr><td>2</td><td><a href="/anime/show/Test">Test</a></td><td>7</td><td>8</td><td>9</td></tr></table>'));
});

test('bỏ qua biểu tượng video để lấy poster anime từ nguồn', () => {
  const html = '<table><tr><td>1</td><td><img src="/images/ytPlayer.png"><img data-src="https://img.anime-stats.net/62524.webp?1"><a href="/anime/show/Test">Test</a></td><td>7</td><td>8</td><td>9</td></tr></table>';
  assert.equal(parseAnimeStatsList(html)[0].image, 'https://img.anime-stats.net/62524.webp?1');
});
