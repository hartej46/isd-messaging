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
import {
  ensureDefaultAccounts,
  validateAndCreateAccount,
  verifyLocalAccount,
} from '@/utils/localAccounts';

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

  async getLocalAccounts() {
    const stored = await readJson(GLOBAL_STORAGE_KEYS.LOCAL_ACCOUNTS, null);
    const merged = ensureDefaultAccounts(stored);
    if (!stored) {
      await writeJson(GLOBAL_STORAGE_KEYS.LOCAL_ACCOUNTS, merged);
    }
    return merged;
  },

  async registerLocalAccount({ name, email, password }) {
    const existing = await this.getLocalAccounts();
    const result = validateAndCreateAccount(existing, { name, email, password });
    if (!result.success) return result;
    await writeJson(GLOBAL_STORAGE_KEYS.LOCAL_ACCOUNTS, result.accounts);
    return { success: true, account: result.account };
  },

  async authenticateLocalAccount({ email, password }) {
    const existing = await this.getLocalAccounts();
    return verifyLocalAccount(existing, { email, password });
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
