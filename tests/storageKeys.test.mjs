import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterKeysForUserMessageClear,
  filterKeysForUserReset,
  filterLegacyGlobalKeys,
  getUserStorageKeys,
  normalizeUserScope,
  threadMessagesKeyForScope,
} from '../src/utils/storageKeys.js';

test('normalizeUserScope produces consistent case-insensitive keys per user', () => {
  assert.equal(
    normalizeUserScope('Hartej@Galaxy.com'),
    normalizeUserScope('  hartej@galaxy.com ')
  );
  assert.notEqual(
    normalizeUserScope('hartej@galaxy.com'),
    normalizeUserScope('alex.rivera@galaxy.com')
  );
  assert.equal(normalizeUserScope(''), 'guest');
  assert.equal(normalizeUserScope(null), 'guest');
});

test('getUserStorageKeys isolates threads, messages, contacts, and settings across users', () => {
  const hartejScope = normalizeUserScope('hartej@galaxy.com');
  const alexScope = normalizeUserScope('alex.rivera@galaxy.com');

  const hartejKeys = getUserStorageKeys(hartejScope);
  const alexKeys = getUserStorageKeys(alexScope);

  assert.notEqual(hartejKeys.THREADS, alexKeys.THREADS);
  assert.notEqual(hartejKeys.SETTINGS, alexKeys.SETTINGS);
  assert.notEqual(hartejKeys.INITIALIZED, alexKeys.INITIALIZED);
  assert.notEqual(
    threadMessagesKeyForScope(hartejScope, 'thread_1'),
    threadMessagesKeyForScope(alexScope, 'thread_1')
  );
});

test('user-scoped clear and reset filters only match the target user keys', () => {
  const hartejScope = normalizeUserScope('hartej@galaxy.com');
  const alexScope = normalizeUserScope('alex.rivera@galaxy.com');
  const hartejKeys = getUserStorageKeys(hartejScope);
  const alexKeys = getUserStorageKeys(alexScope);

  const allKeys = [
    hartejKeys.THREADS,
    hartejKeys.API_DIRECTORY,
    hartejKeys.INITIALIZED,
    hartejKeys.SETTINGS,
    threadMessagesKeyForScope(hartejScope, 't1'),
    alexKeys.THREADS,
    alexKeys.API_DIRECTORY,
    alexKeys.INITIALIZED,
    alexKeys.SETTINGS,
    threadMessagesKeyForScope(alexScope, 't1'),
    '@app_auth_session',
  ];

  const clearedForHartej = filterKeysForUserMessageClear(allKeys, hartejScope);
  assert.deepEqual(clearedForHartej, [
    hartejKeys.THREADS,
    threadMessagesKeyForScope(hartejScope, 't1'),
  ]);

  const resetForAlex = filterKeysForUserReset(allKeys, alexScope);
  assert.deepEqual(resetForAlex, [
    alexKeys.THREADS,
    alexKeys.API_DIRECTORY,
    alexKeys.INITIALIZED,
    threadMessagesKeyForScope(alexScope, 't1'),
  ]);
});

test('filterLegacyGlobalKeys identifies pre-migration shared keys without touching scoped keys', () => {
  const hartejKeys = getUserStorageKeys(normalizeUserScope('hartej@galaxy.com'));
  const allKeys = [
    '@messages_threads',
    '@messages_thread_1',
    '@app_seeded_v1',
    '@app_api_directory',
    '@app_auth_session',
    hartejKeys.THREADS,
  ];

  assert.deepEqual(filterLegacyGlobalKeys(allKeys), [
    '@messages_threads',
    '@messages_thread_1',
    '@app_seeded_v1',
    '@app_api_directory',
  ]);
});
