import {
  DEFAULT_SETTINGS,
  GLOBAL_STORAGE_KEYS,
  cleanupLegacyGlobalStorage,
  getScopedKeys,
  readJson,
  removeKey,
  setActiveUserScope,
  writeJson,
} from './storageHelpers';

export const sessionStorage = {
  cleanupLegacyGlobalStorage() {
    return cleanupLegacyGlobalStorage();
  },

  async getSession() {
    const session = await readJson(GLOBAL_STORAGE_KEYS.AUTH_SESSION, null);
    setActiveUserScope(session?.email || null);
    return session;
  },

  async setSession(session) {
    setActiveUserScope(session?.email || null);
    await writeJson(GLOBAL_STORAGE_KEYS.AUTH_SESSION, session);
    return session;
  },

  async clearSession() {
    setActiveUserScope(null);
    await removeKey(GLOBAL_STORAGE_KEYS.AUTH_SESSION);
  },

  async getSettings() {
    const keys = await getScopedKeys();
    const saved = await readJson(keys.SETTINGS, null);
    return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
  },

  async saveSettings(settings) {
    const keys = await getScopedKeys();
    const current = await this.getSettings();
    const merged = { ...current, ...settings };
    await writeJson(keys.SETTINGS, merged);
    return merged;
  },
};
