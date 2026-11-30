export const GLOBAL_STORAGE_KEYS = {
  AUTH_SESSION: '@app_auth_session',
  LOCAL_ACCOUNTS: '@app_local_accounts_v1',
  MIGRATED_PER_USER: '@app_per_user_migrated_v1',
};

export const LEGACY_GLOBAL_KEYS = [
  '@messages_threads',
  '@app_api_directory',
  '@app_device_contacts',
  '@app_contacts_synced_at',
  '@app_user_settings',
  '@app_seeded_v1',
];

export const LEGACY_MESSAGES_PREFIX = '@messages_';

export const DEFAULT_SETTINGS = {
  theme: 'system',
  autoReply: true,
  notifications: true,
};

export function normalizeUserScope(email) {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return 'guest';
  return encodeURIComponent(clean);
}

export function getUserStorageKeys(scope) {
  const cleanScope = scope || 'guest';
  const prefix = `@user_${cleanScope}_`;
  return {
    SCOPE: cleanScope,
    PREFIX: prefix,
    THREADS: `${prefix}threads`,
    THREAD_MESSAGES_PREFIX: `${prefix}thread_`,
    API_DIRECTORY: `${prefix}api_directory`,
    DEVICE_CONTACTS: `${prefix}device_contacts`,
    CONTACTS_SYNCED_AT: `${prefix}contacts_synced_at`,
    SETTINGS: `${prefix}settings`,
    INITIALIZED: `${prefix}initialized_v1`,
    DEMO_APPLIED: `${prefix}demo_applied_v1`,
  };
}

export function threadMessagesKeyForScope(scope, threadId) {
  const cleanScope = scope || 'guest';
  return `@user_${cleanScope}_thread_${threadId}`;
}

export function filterKeysForUserMessageClear(allKeys, scope) {
  const keys = getUserStorageKeys(scope);
  return (allKeys || []).filter(
    (k) => k === keys.THREADS || k.startsWith(keys.THREAD_MESSAGES_PREFIX)
  );
}

export function filterKeysForUserReset(allKeys, scope) {
  const keys = getUserStorageKeys(scope);
  return (allKeys || []).filter(
    (k) =>
      k === keys.THREADS ||
      k === keys.INITIALIZED ||
      k === keys.API_DIRECTORY ||
      k.startsWith(keys.THREAD_MESSAGES_PREFIX)
  );
}

export function filterLegacyGlobalKeys(allKeys) {
  return (allKeys || []).filter(
    (k) => k.startsWith(LEGACY_MESSAGES_PREFIX) || LEGACY_GLOBAL_KEYS.includes(k)
  );
}
