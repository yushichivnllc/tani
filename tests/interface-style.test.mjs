import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyInterfaceStyle, readInterfaceStyle, INTERFACE_STYLE_KEY } from '../lib/interface-style.ts';

test('style can be applied, persisted and restored without changing the saved accent', () => {
  const data = new Map([['tanime_accent', '#123456']]);
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const attrs = new Map();
  const root = { setAttribute: (key, value) => attrs.set(key, value), removeAttribute: key => attrs.delete(key) };
  assert.equal(readInterfaceStyle(storage), 'classic');
  applyInterfaceStyle('pixel', root, storage);
  assert.equal(attrs.get('data-style'), 'pixel');
  assert.equal(readInterfaceStyle(storage), 'pixel');
  applyInterfaceStyle('classic', root, storage);
  assert.equal(attrs.has('data-style'), false);
  assert.equal(data.get(INTERFACE_STYLE_KEY), 'classic');
  assert.equal(data.get('tanime_accent'), '#123456');
});

test('unknown or blocked storage falls back safely and still applies for the session', () => {
  assert.equal(readInterfaceStyle({ getItem: () => 'unknown' }), 'classic');
  assert.equal(readInterfaceStyle({ getItem: () => { throw new Error('blocked'); } }), 'classic');
  let applied = '';
  applyInterfaceStyle('pixel', { setAttribute: (_key, value) => { applied = value; }, removeAttribute() {} }, { setItem: () => { throw new Error('blocked'); } });
  assert.equal(applied, 'pixel');
});

test('Yellow Spotlight persists and can be restored independently of the accent', () => {
  const data = new Map([['tanime_accent', '#123456']]);
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const attrs = new Map();
  const root = { setAttribute: (key, value) => attrs.set(key, value), removeAttribute: key => attrs.delete(key) };
  applyInterfaceStyle('spotlight', root, storage);
  assert.equal(readInterfaceStyle(storage), 'spotlight');
  assert.equal(attrs.get('data-style'), 'spotlight');
  applyInterfaceStyle('classic', root, storage);
  assert.equal(attrs.has('data-style'), false);
  assert.equal(data.get('tanime_accent'), '#123456');
});

test('legacy Fresh Buddy selection migrates to Yellow Spotlight', () => {
  assert.equal(readInterfaceStyle({ getItem: () => 'fresh' }), 'spotlight');
});

test('accent preferences are independent per interface style', async () => {
  const { readStyleAccent, accentStorageKey } = await import('../lib/interface-style.ts');
  const data = new Map([['tanime_accent', '#112233'], ['tanime_accent_pixel', '#445566']]);
  const storage = { getItem: key => data.get(key) ?? null };
  assert.equal(readStyleAccent('classic', storage), '#112233');
  assert.equal(readStyleAccent('pixel', storage), '#445566');
  assert.equal(readStyleAccent('spotlight', storage), '#ffca05');
  assert.equal(accentStorageKey('spotlight'), 'tanime_accent_spotlight');
  data.set('tanime_accent_pixel', 'invalid');
  assert.equal(readStyleAccent('pixel', storage), '#ff7900');
});

test('Windows XP style and its independent purple accent persist', async () => {
  const { readStyleAccent, accentStorageKey } = await import('../lib/interface-style.ts');
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const attrs = new Map();
  const root = { setAttribute: (key, value) => attrs.set(key, value), removeAttribute: key => attrs.delete(key) };
  applyInterfaceStyle('winxp', root, storage);
  assert.equal(readInterfaceStyle(storage), 'winxp');
  assert.equal(attrs.get('data-style'), 'winxp');
  assert.equal(readStyleAccent('winxp', storage), '#8b27d7');
  storage.setItem(accentStorageKey('winxp'), '#123456');
  assert.equal(readStyleAccent('winxp', storage), '#123456');
  assert.equal(readStyleAccent('classic', storage), '#c6f432');
});

test('Blue Byte and its independent accent are restored', async () => {
  const { readStyleAccent, accentStorageKey } = await import('../lib/interface-style.ts');
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const attrs = new Map();
  const root = { setAttribute: (key, value) => attrs.set(key, value), removeAttribute: key => attrs.delete(key) };
  applyInterfaceStyle('bluebyte', root, storage);
  assert.equal(readInterfaceStyle(storage), 'bluebyte');
  assert.equal(attrs.get('data-style'), 'bluebyte');
  assert.equal(readStyleAccent('bluebyte', storage), '#003b79');
  storage.setItem(accentStorageKey('bluebyte'), '#123456');
  assert.equal(readStyleAccent('bluebyte', storage), '#123456');
  assert.equal(readStyleAccent('classic', storage), '#c6f432');
});

test('Neon Grid restores its style and keeps an independent customizable accent', async () => {
  const { readStyleAccent, accentStorageKey } = await import('../lib/interface-style.ts');
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const attrs = new Map();
  const root = { setAttribute: (key, value) => attrs.set(key, value), removeAttribute: key => attrs.delete(key) };
  applyInterfaceStyle('neongrid', root, storage);
  assert.equal(readInterfaceStyle(storage), 'neongrid');
  assert.equal(attrs.get('data-style'), 'neongrid');
  assert.equal(readStyleAccent('neongrid', storage), '#d6ff00');
  storage.setItem(accentStorageKey('neongrid'), '#123456');
  assert.equal(readStyleAccent('neongrid', storage), '#123456');
  assert.equal(readStyleAccent('classic', storage), '#c6f432');
});
