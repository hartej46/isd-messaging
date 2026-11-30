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

const memoryFallbackStore =
  globalThis.__ISD_MEM_STORE__ ||
  (globalThis.__ISD_MEM_STORE__ = new Map());
let activeUserScope = null;
let webStorageUnavailable = false;

function shouldUseMemoryOnly() {
  if (webStorageUnavailable) return true;
  if (typeof window === 'undefined') return false;
  try {
    const probeKey = '__isd_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return false;
  } catch {
    webStorageUnavailable = true;
    return true;
  }
}

export async function safeGetItem(key) {
  if (shouldUseMemoryOnly()) {
    return memoryFallbackStore.get(key) ?? null;
  }
  try {
    const value = await AsyncStorage.getItem(key);
    return value !== null ? value : memoryFallbackStore.get(key) ?? null;
  } catch {
    webStorageUnavailable = true;
    return memoryFallbackStore.get(key) ?? null;
  }
}

export async function safeSetItem(key, value) {
  memoryFallbackStore.set(key, value);
  if (shouldUseMemoryOnly()) return;
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    webStorageUnavailable = true;
  }
}

export async function safeRemoveItem(key) {
  memoryFallbackStore.delete(key);
  if (shouldUseMemoryOnly()) return;
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    webStorageUnavailable = true;
  }
}

export async function safeGetAllKeys() {
  if (shouldUseMemoryOnly()) {
    return Array.from(memoryFallbackStore.keys());
  }
  try {
    const keys = await AsyncStorage.getAllKeys();
    const merged = new Set([...keys, ...memoryFallbackStore.keys()]);
    return Array.from(merged);
  } catch {
    webStorageUnavailable = true;
    return Array.from(memoryFallbackStore.keys());
  }
}

export async function safeMultiRemove(keys) {
  keys.forEach((k) => memoryFallbackStore.delete(k));
  if (shouldUseMemoryOnly()) return;
  try {
    await AsyncStorage.multiRemove(keys);
  } catch {
    webStorageUnavailable = true;
  }
}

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
    const migrated = await safeGetItem(GLOBAL_STORAGE_KEYS.MIGRATED_PER_USER);
    if (migrated === 'true') return;
    const allKeys = await safeGetAllKeys();
    const legacyKeys = filterLegacyGlobalKeys(allKeys);
    if (legacyKeys.length > 0) {
      await safeMultiRemove(legacyKeys);
    }
    await safeSetItem(GLOBAL_STORAGE_KEYS.MIGRATED_PER_USER, 'true');
  } catch (error) {
    console.error('Failed to clean up legacy storage keys:', error);
  }
}

export async function readJson(key, fallback = null) {
  try {
    const raw = await safeGetItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Failed to read key ${key}:`, error);
    return fallback;
  }
}

export async function writeJson(key, value) {
  await safeSetItem(key, JSON.stringify(value));
}

export async function removeKey(key) {
  await safeRemoveItem(key);
}
