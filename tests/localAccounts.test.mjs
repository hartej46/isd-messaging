import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DEMO_ACCOUNTS,
  ensureDefaultAccounts,
  validateAndCreateAccount,
  verifyLocalAccount,
} from '../src/utils/localAccounts.js';

test('ensureDefaultAccounts includes the two quick-demo accounts', () => {
  const accounts = ensureDefaultAccounts([]);
  assert.equal(accounts.length, DEFAULT_DEMO_ACCOUNTS.length);
  assert.deepEqual(
    accounts.map((a) => a.email),
    ['hartej@galaxy.com', 'alex.rivera@galaxy.com']
  );
});

test('validateAndCreateAccount creates a new account and rejects duplicates or short passwords', () => {
  const weak = validateAndCreateAccount([], {
    name: 'Sam',
    email: 'sam@test.com',
    password: '123',
  });
  assert.equal(weak.success, false);
  assert.equal(weak.code, 'WEAK_PASSWORD');

  const created = validateAndCreateAccount([], {
    name: 'Sam Lee',
    email: 'Sam@Test.com',
    password: 'secret',
  });
  assert.equal(created.success, true);
  assert.equal(created.account.email, 'sam@test.com');
  assert.equal(created.account.name, 'Sam Lee');

  const dup = validateAndCreateAccount(created.accounts, {
    name: 'Sam Again',
    email: 'sam@test.com',
    password: 'secret',
  });
  assert.equal(dup.success, false);
  assert.equal(dup.code, 'ALREADY_EXISTS');
});

test('verifyLocalAccount checks missing account, wrong password, and valid login', () => {
  const created = validateAndCreateAccount([], {
    name: 'Sam Lee',
    email: 'sam@test.com',
    password: 'secret',
  });

  const missing = verifyLocalAccount(created.accounts, {
    email: 'unknown@test.com',
    password: 'secret',
  });
  assert.equal(missing.success, false);
  assert.equal(missing.code, 'NOT_FOUND');

  const wrong = verifyLocalAccount(created.accounts, {
    email: 'sam@test.com',
    password: 'wrong',
  });
  assert.equal(wrong.success, false);
  assert.equal(wrong.code, 'WRONG_PASSWORD');

  const ok = verifyLocalAccount(created.accounts, {
    email: 'SAM@test.com',
    password: 'secret',
  });
  assert.equal(ok.success, true);
  assert.equal(ok.account.name, 'Sam Lee');
});
