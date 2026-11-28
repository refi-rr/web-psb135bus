import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRequestOptions } from '../src/api.js';

test('CMS mutation keeps JSON content type together with CSRF header', () => {
  const options = buildRequestOptions({
    method: 'PUT',
    body: JSON.stringify({ brand: { name: '135 Trans' } }),
    headers: { 'x-csrf-token': 'csrf-test-token' }
  });

  assert.equal(options.method, 'PUT');
  assert.equal(options.credentials, 'same-origin');
  assert.equal(options.headers['Content-Type'], 'application/json');
  assert.equal(options.headers['x-csrf-token'], 'csrf-test-token');
});

test('caller may still override content type explicitly', () => {
  const options = buildRequestOptions({ headers: { 'Content-Type': 'application/merge-patch+json' } });
  assert.equal(options.headers['Content-Type'], 'application/merge-patch+json');
});
