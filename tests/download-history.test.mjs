import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterDownloadHistory } from '../lib/download-history.ts';

const rows = [{ name: 'Phim đầu', epName: 'Tập 1' }, { name: 'Tiên Nghịch', epName: 'Tập 2' }, { name: 'Tiên Nghịch', epName: 'Tập 3' }];
test('search matches title or episode and preserves original indices for removal', () => {
  assert.deepEqual(filterDownloadHistory(rows, ' TIÊN NGHỊCH ').map(row => row.index), [1, 2]);
  assert.deepEqual(filterDownloadHistory(rows, 'tập 3').map(row => row.index), [2]);
  assert.deepEqual(filterDownloadHistory(rows, '').map(row => row.index), [0, 1, 2]);
  assert.deepEqual(filterDownloadHistory(rows, 'không có'), []);
});
