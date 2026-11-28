import test from 'node:test';
import assert from 'node:assert/strict';
import { validateImageData, validateInquiry } from '../server/validation.js';

test('inquiry accepts a valid Indonesian booking request', () => {
  const { data, errors } = validateInquiry({ name: 'Rina', phone: '+62 812-3456-7890', passengers: 22, destination: 'Bandung' });
  assert.deepEqual(errors, []);
  assert.equal(data.passengers, 22);
});

test('inquiry rejects missing contact and destination data', () => {
  const { errors } = validateInquiry({ name: 'A', phone: '123', passengers: 0 });
  assert.ok(errors.length >= 3);
});

test('image data only accepts supported base64 data URLs', () => {
  assert.equal(validateImageData('data:image/png;base64,aGVsbG8='), true);
  assert.equal(validateImageData('https://example.com/bus.png'), false);
});
