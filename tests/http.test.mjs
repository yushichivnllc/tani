import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJsonResponse } from '../lib/http.ts';

const fallback = 'Không thể tải dữ liệu. Vui lòng thử lại sau.';
test('reads a JSON success response', async () => {
  assert.deepEqual(await readJsonResponse(new Response('{"entries":[1]}'), fallback), { entries: [1] });
});
test('handles an HTML error page without leaking the JSON parser exception', async () => {
  await assert.rejects(readJsonResponse(new Response('<!DOCTYPE html><html>error</html>', { status: 502 }), fallback), { message: fallback });
});
test('handles an HTML success response as invalid', async () => {
  await assert.rejects(readJsonResponse(new Response('<!DOCTYPE html>'), fallback), { message: fallback });
});
test('returns a useful JSON error from the API', async () => {
  await assert.rejects(readJsonResponse(new Response('{"error":"Nguồn không khả dụng"}', { status: 502 }), fallback), { message: 'Nguồn không khả dụng' });
});
test('handles malformed JSON', async () => {
  await assert.rejects(readJsonResponse(new Response('{broken'), fallback), { message: fallback });
});
