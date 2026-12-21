import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exactCover } from '../lib/anime-cover.ts';

const item = { title: { romaji: 'Ao Ashi Season 2', english: 'Aoashi Season 2' }, synonyms: [], coverImage: { large: 'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/example.jpg' } };
test('selects a cover only for an exact matching title', () => {
  assert.equal(exactCover('Ao Ashi Season 2', [item]), item.coverImage.large);
  assert.equal(exactCover('Ao Ashi', [item]), null);
  assert.equal(exactCover('Ao Ashi Season 2', [item, item]), null);
  assert.equal(exactCover('Ao Ashi Season 2', [{ ...item, coverImage: { large: 'https://elsewhere.test/cover.jpg' } }]), null);
});
