import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchWaifuBest, fetchGalleryBatch } from '../lib/imageSources.ts';

test('SFW and NSFW batches accept only explicitly matching provider classifications', async () => {
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async url => {
    requests.push(String(url));
    return new Response(JSON.stringify({ items: [
      { id: 1, url: 'https://example.test/safe.jpg', isNsfw: false },
      { id: 2, url: 'https://example.test/adult.jpg', isNsfw: true },
      { id: 3, url: 'https://example.test/unknown.jpg' },
    ] }), { status: 200 });
  };
  try {
    const safe = await fetchWaifuBest(3);
    const adult = await fetchGalleryBatch(true);
    assert.deepEqual(safe.map(i => i.id), ['waifu-1']);
    assert.deepEqual(adult.map(i => i.id), ['waifu-2']);
    assert.equal(requests.length, 2);
    assert.equal(new URL(requests[0]).searchParams.get('isNsfw'), 'False');
    assert.equal(new URL(requests[1]).searchParams.get('isNsfw'), 'True');
  } finally { globalThis.fetch = original; }
});
