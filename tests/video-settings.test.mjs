import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeVideoFilters, readVideoFilters, videoFilterCss } from '../lib/video-settings.ts';

test('defaults and malformed saved settings are safe', () => {
  const defaults = { brightness: 100, contrast: 100, saturation: 100, warmth: 0 };
  assert.deepEqual(readVideoFilters({ getItem: () => '{bad' }), defaults);
  assert.deepEqual(readVideoFilters({ getItem: () => { throw new Error('blocked'); } }), defaults);
  assert.deepEqual(normalizeVideoFilters({ brightness: '100', contrast: null }), defaults);
});

test('video filters clamp values, persist values when loaded, and produce a bounded CSS filter', () => {
  const filters = readVideoFilters({ getItem: () => JSON.stringify({ brightness: 180, contrast: 70.3, saturation: -1, warmth: 40 }) });
  assert.deepEqual(filters, { brightness: 150, contrast: 70, saturation: 0, warmth: 40 });
  assert.equal(videoFilterCss(filters), 'brightness(150%) contrast(70%) saturate(0%) sepia(40%)');
});
