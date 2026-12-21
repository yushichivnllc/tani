import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldUseEmbed } from '../lib/player-choice.ts';

test('Tani is preferred for available direct streams and embed is used when necessary or requested', () => {
  const both = { link_m3u8: 'https://media.example/video.m3u8', link_embed: 'https://media.example/player' };
  assert.equal(shouldUseEmbed(both, false), false);
  assert.equal(shouldUseEmbed(both, true), true);
  assert.equal(shouldUseEmbed({ link_embed: both.link_embed }, false), true);
  assert.equal(shouldUseEmbed({ link_m3u8: both.link_m3u8 }, true), false);
  assert.equal(shouldUseEmbed(null, false), false);
});
