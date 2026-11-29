import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_SETTINGS,
  GLOBAL_STORAGE_KEYS,
  filterKeysForUserMessageClear,
  filterKeysForUserReset,
  filterLegacyGlobalKeys,
  getUserStorageKeys,
  normalizeUserScope,
  threadMessagesKeyForScope,
} from '@/utils/storageKeys';

export {
  DEFAULT_SETTINGS,
  GLOBAL_STORAGE_KEYS,
  filterKeysForUserMessageClear,
  filterKeysForUserReset,
  getUserStorageKeys,
  normalizeUserScope,
  threadMessagesKeyForScope,
};

let activeUserScope = null;

export function setActiveUserScope(email) {
  activeUserScope = email ? normalizeUserScope(email) : null;
}

export function getActiveUserScope() {
  return activeUserScope;
}

export async function resolveUserScope() {
  if (activeUserScope) return activeUserScope;
  const session = await readJson(GLOBAL_STORAGE_KEYS.AUTH_SESSION, null);
  if (session?.email) {
    activeUserScope = normalizeUserScope(session.email);
    return activeUserScope;
  }
  return 'guest';
}

export async function getScopedKeys() {
  const scope = await resolveUserScope();
  return getUserStorageKeys(scope);
}

export async function cleanupLegacyGlobalStorage() {
  try {
    const migrated = await AsyncStorage.getItem(GLOBAL_STORAGE_KEYS.MIGRATED_PER_USER);
    if (migrated === 'true') return;
    const allKeys = await AsyncStorage.getAllKeys();
    const legacyKeys = filterLegacyGlobalKeys(allKeys);
    if (legacyKeys.length > 0) {
      await AsyncStorage.multiRemove(legacyKeys);
    }
    await AsyncStorage.setItem(GLOBAL_STORAGE_KEYS.MIGRATED_PER_USER, 'true');
  } catch (error) {
    console.error('Failed to clean up legacy storage keys:', error);
  }
}

export async function readJson(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Failed to read key ${key}:`, error);
    return fallback;
  }
}

export async function writeJson(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function removeKey(key) {
  await AsyncStorage.removeItem(key);
}
