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

test('initial server selection prefers a direct stream for the same episode and language variant', async () => {
  const { findPreferredDirectServer } = await import('../lib/player-choice.ts');
  const servers = [
    { server_name: 'Vietsub #1', server_data: [{ name: '1' }, { name: '2' }] },
    { server_name: 'Lồng tiếng #1', server_data: [{ name: '2', link_m3u8: 'https://example.com/dub.m3u8' }] },
    { server_name: 'Vietsub #2', server_data: [{ name: '2', link_m3u8: 'https://example.com/video.m3u8' }] },
  ];
  assert.deepEqual(findPreferredDirectServer(servers, 0, 1), { serverIndex: 2, episodeIndex: 0 });
  assert.deepEqual(findPreferredDirectServer(servers, 0, 0), { serverIndex: 0, episodeIndex: 0 });
  assert.deepEqual(findPreferredDirectServer(servers, 2, 0), { serverIndex: 2, episodeIndex: 0 });
  assert.deepEqual(findPreferredDirectServer(servers.slice(0, 2), 0, 1), { serverIndex: 0, episodeIndex: 1 });
  assert.deepEqual(findPreferredDirectServer([], 0, 0), { serverIndex: 0, episodeIndex: 0 });
});
