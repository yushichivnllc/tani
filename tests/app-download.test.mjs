import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findApkReleaseAsset } from '../lib/app-download.ts';

test('selects the stable APK asset from a public release', () => {
  const asset = { name: 't-anime.apk', browser_download_url: 'https://example.test/t-anime.apk' };
  assert.equal(findApkReleaseAsset({ assets: [{ name: 'SHA256SUMS.txt', browser_download_url: 'https://example.test/SHA256SUMS.txt' }, asset] }), asset);
});

test('does not select missing or incomplete APK assets', () => {
  assert.equal(findApkReleaseAsset(null), undefined);
  assert.equal(findApkReleaseAsset({}), undefined);
  assert.equal(findApkReleaseAsset({ assets: [{ name: 't-anime-debug.apk', browser_download_url: 'https://example.test/debug.apk' }] }), undefined);
  assert.equal(findApkReleaseAsset({ assets: [{ name: 't-anime.apk', browser_download_url: '' }] }), undefined);
  assert.equal(findApkReleaseAsset({ assets: [{ name: 't-anime.apk' }] }), undefined);
});
