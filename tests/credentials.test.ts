import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeRosterIndex, validPassword } from '../src/domain/credentials.ts';
import { hashPassword, verifyPassword } from '../src/server/password.ts';

test('password limits count Unicode code points and preserve spaces', async () => {
  assert.equal(validPassword('🧪'.repeat(7)), false);
  assert.equal(validPassword('🧪'.repeat(129)), false);
  for (const length of [8, 128]) {
    const password = ` ${'🧪'.repeat(length - 2)} `;
    assert.equal(validPassword(password), true);
    const hash = await hashPassword(password);
    assert.match(hash, /^\$argon2id\$/);
    assert.equal(await verifyPassword(password, hash), true);
    assert.equal(await verifyPassword(`${password}x`, hash), false);
  }
});

test('roster normalization accepts only the approved index format', () => {
  assert.equal(normalizeRosterIndex(' 249901a '), '249901A');
  assert.equal(normalizeRosterIndex('239901A'), null);
  assert.equal(normalizeRosterIndex('249901ſ'), null);
  assert.equal(normalizeRosterIndex('249901AA'), null);
});
